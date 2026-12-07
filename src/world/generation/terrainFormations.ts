import type { GridConfig } from '../../config/gameConfig.js';
import { vectorKey } from '../../core/math.js';
import { biomeCountsAs, type BiomeDefinition } from '../biomes.js';
import { formatRoomId, parseCoordinateRoomId } from '../roomAddress.js';
import type { BiomeMap } from './biomeMap.js';
import type { EdgeAccessPlan, EdgeSide } from './edgeAccess.js';
import { cellsForEdgeRunup } from './edgeAccess.js';
import type { WorldGenerationIdentity } from './worldGenerationIdentity.js';
import { hashChance, hashString } from './worldHash.js';

export type TerrainFormationKind =
  | 'outcrops'
  | 'mesa'
  | 'peninsula'
  | 'escarpment'
  | 'ridge'
  | 'spurs'
  | 'basin'
  | 'canyon'
  | 'mountain';

export interface TerrainFormationMetadata {
  id: string;
  kind: TerrainFormationKind;
  bounds: { left: number; top: number; width: number; height: number; z: number };
  rockiness: number;
}

export interface TerrainFormationRoomPlan {
  metadata: TerrainFormationMetadata;
  solidCells: ReadonlySet<string>;
  protectedCells: ReadonlySet<string>;
  internalSides: ReadonlySet<EdgeSide>;
}

interface RegionalPlan {
  metadata: TerrainFormationMetadata;
  rooms: Map<string, TerrainFormationRoomPlan>;
}

const REGION_SIZE = 8;
const RUNUP = 5;
const SIDES = ['north', 'south', 'west', 'east'] as const;
const LOW: readonly TerrainFormationKind[] = ['outcrops', 'peninsula', 'mesa', 'basin'];
const HIGH: readonly TerrainFormationKind[] = [
  'escarpment', 'ridge', 'spurs', 'basin', 'canyon', 'mountain', 'mesa',
];
const NEIGHBORS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

function eligible(biome: BiomeDefinition): boolean {
  return (
    !biomeCountsAs(biome.id, 'ocean') &&
    biome.id !== 'elderwood-maze' &&
    biome.id !== 'mosaic-coast' &&
    biome.id !== 'home-hearth'
  );
}

/** Pure regional geometry. It never generates a neighboring RoomSnapshot. */
export class TerrainFormationResolver {
  private readonly cache = new Map<string, RegionalPlan | null>();

  constructor(
    private readonly grid: GridConfig,
    private readonly biomeMap: Pick<BiomeMap, 'getBiomeForRoomId'>,
    private readonly identity: WorldGenerationIdentity,
    private readonly canClaimRoom: (roomId: string) => boolean,
    private readonly edgeAccess: (roomId: string) => readonly EdgeAccessPlan[],
  ) {}

  resolve(roomId: string): TerrainFormationRoomPlan | undefined {
    const coord = parseCoordinateRoomId(roomId);
    if (!coord || this.grid.cols < 24 || this.grid.rows < 22) return undefined;
    const rx = Math.floor(coord.x / REGION_SIZE);
    const ry = Math.floor(coord.y / REGION_SIZE);
    const key = formatRoomId({ x: rx, y: ry, z: coord.z });
    if (!this.cache.has(key)) {
      if (this.cache.size >= 64) {
        const oldest = this.cache.keys().next().value;
        if (oldest !== undefined) this.cache.delete(oldest);
      }
      this.cache.set(key, this.planRegion(rx, ry, coord.z));
    }
    return this.cache.get(key)?.rooms.get(roomId);
  }

  private planRegion(rx: number, ry: number, z: number): RegionalPlan | null {
    const seed = `${this.identity.seed}:terrain:${rx},${ry},${z}`;
    const roll = hashString(`${seed}:presence`);
    const baseX = rx * REGION_SIZE;
    const baseY = ry * REGION_SIZE;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const h = (label: string) => hashString(`${seed}:${attempt}:${label}`);
      const ax = baseX + h('x') % REGION_SIZE;
      const ay = baseY + h('y') % REGION_SIZE;
      const biome = this.biomeMap.getBiomeForRoomId(formatRoomId({ x: ax, y: ay, z }));
      if (!eligible(biome)) continue;
      // Regional variation is shared by the whole formation, not rolled per room.
      const rockiness = Math.max(0, Math.min(100, (biome.rockiness ?? 25) + h('bias') % 31 - 15));
      if (!hashChance(roll, 12 + rockiness * 0.75)) continue;
      const pool = h('family') % 100 < rockiness ? HIGH : LOW;
      const kind = pool[h('kind') % pool.length]!;
      const length = 3 + h('length') % (rockiness >= 60 ? 3 : 2);
      let width = kind === 'outcrops' ? 2 : kind === 'basin' || kind === 'mountain' ? 3 + h('w') % 2 : length;
      let height = kind === 'outcrops' ? 2 : kind === 'basin' || kind === 'mountain' ? width : 2 + h('height') % 2;
      const rotate = h('rotation') % 2 === 0;
      if (rotate) [width, height] = [height, width];
      const left = Math.min(ax, baseX + REGION_SIZE - width);
      const top = Math.min(ay, baseY + REGION_SIZE - height);
      const bounds = { left, top, width, height, z };
      const ids: string[] = [];
      let allowed = true;
      for (let y = top; y < top + height && allowed; y += 1) {
        for (let x = left; x < left + width; x += 1) {
          const id = formatRoomId({ x, y, z });
          if (
            (z === 0 && Math.max(Math.abs(x), Math.abs(y)) <= 2) ||
            this.biomeMap.getBiomeForRoomId(id).id !== biome.id ||
            !this.canClaimRoom(id)
          ) {
            allowed = false;
            break;
          }
          // Forest threshold strips are generated separately; leave their surroundings alone.
          if (NEIGHBORS.some(([dx, dy]) =>
            this.biomeMap.getBiomeForRoomId(formatRoomId({ x: x + dx, y: y + dy, z })).id === 'elderwood-maze'
          )) {
            allowed = false;
            break;
          }
          ids.push(id);
        }
      }
      if (!allowed) continue;
      const metadata = { id: `terrain:${rx},${ry},${z}:${h('id').toString(36)}`, kind, bounds, rockiness };
      const plan = this.buildPlan(metadata, ids, h, rotate);
      if (plan) return plan;
    }
    return null;
  }

  private buildPlan(
    metadata: TerrainFormationMetadata,
    ids: readonly string[],
    hash: (label: string) => number,
    rotate: boolean,
  ): RegionalPlan | null {
    const { bounds, kind, rockiness } = metadata;
    const { cols, rows } = this.grid;
    const w = bounds.width * cols;
    const h = bounds.height * rows;
    const mask = new Uint8Array(w * h);
    // A stepped contour is made from chunky rectangular blocks, never diagonal collision.
    const step = 4 + hash('step') % 3;
    const uSize = rotate ? h : w;
    const vSize = rotate ? w : h;
    const thick = 0.17 + rockiness * 0.0014;
    const wobble = (u: number, label: string) => (hash(`${label}:${Math.floor(u / (step * 3))}`) % 5 - 2) * 0.025;
    for (let y = RUNUP; y < h - RUNUP; y += 1) {
      for (let x = RUNUP; x < w - RUNUP; x += 1) {
        const u = Math.floor((rotate ? y : x) / step) * step + step / 2;
        const v = Math.floor((rotate ? x : y) / step) * step + step / 2;
        const a = u / uSize;
        const b = v / vSize;
        const center = 0.5 + wobble(u, 'center');
        const dist = Math.abs(b - center);
        const dx = Math.abs(a - 0.5);
        let solid = false;
        switch (kind) {
          case 'outcrops':
            solid = (Math.abs(a - 0.27) < 0.13 && Math.abs(b - 0.34) < 0.16) ||
              (Math.abs(a - 0.71) < 0.16 && Math.abs(b - 0.68) < 0.19);
            break;
          case 'mesa':
            solid = dx < 0.31 && dist < thick + wobble(u, 'mesa') &&
              !(a > 0.52 && b < center - 0.05 && a < 0.64);
            break;
          case 'peninsula':
            solid = a < 0.76 && a > 0.04 && dist < thick * (1.35 - a) + wobble(u, 'peninsula');
            break;
          case 'escarpment':
            solid = a > 0.05 && a < 0.94 && b > 0.2 + wobble(u, 'face') && b < 0.2 + thick + wobble(u, 'back');
            break;
          case 'ridge':
            solid = a > 0.045 && a < 0.95 && dist < thick * 0.62 + wobble(u, 'ridge');
            break;
          case 'spurs':
            solid = a > 0.07 && a < 0.93 && (dist < thick * 0.48 ||
              (Math.floor(a * 6) % 2 === 0 && b > center && b < center + thick * 1.45));
            break;
          case 'basin': {
            const outer = dx < 0.34 + wobble(u, 'outer') && dist < 0.34;
            const inner = dx < 0.21 && dist < 0.20;
            // An opening wider than a typical classic obstacle leads to the hollow.
            const mouth = a > 0.48 && a < 0.62 && b >= center;
            solid = outer && !inner && !mouth;
            break;
          }
          case 'canyon':
            solid = a > 0.06 && a < 0.94 && ((b > 0.10 && b < center - 0.14) ||
              (b > center + 0.14 && b < 0.90));
            break;
          case 'mountain':
            solid = dx < 0.40 && dist < 0.34 - dx * 0.30 + wobble(u, 'mass') &&
              !(a > 0.42 && a < 0.57) && !(b > center && b < center + 0.09 && a > 0.57);
            break;
        }
        if (solid) mask[y * w + x] = 1;
      }
    }

    // Canonical seams: a lane is either open with five safe tiles on BOTH
    // sides, or blocked on both sides. Close intersecting strips to a fixed point
    // so perpendicular crossings at a four-room corner cannot contradict each other.
    let changed = true;
    while (changed) {
      changed = false;
      const close = (indices: number[]) => {
        if (!indices.some((index) => mask[index] === 1)) return;
        for (const index of indices) {
          if (!mask[index]) {
            mask[index] = 1;
            changed = true;
          }
        }
      };
      for (let x = cols; x < w; x += cols) {
        for (let y = RUNUP; y < h - RUNUP; y += 1) {
          close(Array.from({ length: RUNUP * 2 }, (_, n) => y * w + x - RUNUP + n));
        }
      }
      for (let y = rows; y < h; y += rows) {
        for (let x = RUNUP; x < w - RUNUP; x += 1) {
          close(Array.from({ length: RUNUP * 2 }, (_, n) => (y - RUNUP + n) * w + x));
        }
      }
    }
    // Reject disconnected hollows, excessive occupancy and featureless candidates.
    const openCount = mask.reduce((count, value) => count + (value === 0 ? 1 : 0), 0);
    if (openCount < w * h * 0.48 || openCount > w * h * 0.94) return null;
    const seen = new Uint8Array(w * h);
    const queue = [0];
    seen[0] = 1;
    for (let i = 0; i < queue.length; i += 1) {
      const index = queue[i]!;
      const x = index % w;
      const y = Math.floor(index / w);
      for (const [dx, dy] of NEIGHBORS) {
        const nx = x + dx;
        const ny = y + dy;
        const next = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[next] || mask[next]) continue;
        seen[next] = 1;
        queue.push(next);
      }
    }
    if (queue.length !== openCount) return null;

    const rooms = new Map<string, TerrainFormationRoomPlan>();
    for (const roomId of ids) {
      const coord = parseCoordinateRoomId(roomId)!;
      const ox = (coord.x - bounds.left) * cols;
      const oy = (coord.y - bounds.top) * rows;
      const internalSides = new Set<EdgeSide>();
      if (ox > 0) internalSides.add('west');
      if (ox + cols < w) internalSides.add('east');
      if (oy > 0) internalSides.add('north');
      if (oy + rows < h) internalSides.add('south');
      const solidCells = new Set<string>();
      const protectedCells = new Set<string>();
      const local = (x: number, y: number) => mask[(oy + y) * w + ox + x] === 1;
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const key = vectorKey({ x, y });
          if (local(x, y)) {
            solidCells.add(key);
            protectedCells.add(key);
          }
          const internalRunup = (internalSides.has('west') && x < RUNUP) ||
            (internalSides.has('east') && x >= cols - RUNUP) ||
            (internalSides.has('north') && y < RUNUP) ||
            (internalSides.has('south') && y >= rows - RUNUP);
          // Do not change an exterior border lane that belongs to another generator.
          const outsideRunup = (!internalSides.has('west') && x < RUNUP) ||
            (!internalSides.has('east') && x >= cols - RUNUP) ||
            (!internalSides.has('north') && y < RUNUP) ||
            (!internalSides.has('south') && y >= rows - RUNUP);
          if (internalRunup && !outsideRunup) protectedCells.add(key);
        }
      }
      if (solidCells.size > cols * rows * 0.74) return null;
      const external = this.edgeAccess(roomId).filter((plan) => !internalSides.has(plan.side));
      for (const plan of external) {
        for (const key of cellsForEdgeRunup(this.grid, plan)) protectedCells.add(key);
      }
      if (!this.reserveRoutes(local, protectedCells, internalSides, external)) return null;
      rooms.set(roomId, { metadata, solidCells, protectedCells, internalSides });
    }
    return { metadata, rooms };
  }

  /** Protect a three-tile-wide backbone between every usable entrance in each
   * local component, without reserving all of the room's open floor. */
  private reserveRoutes(
    solid: (x: number, y: number) => boolean,
    reserved: Set<string>,
    internal: ReadonlySet<EdgeSide>,
    external: readonly EdgeAccessPlan[],
  ): boolean {
    const { cols, rows } = this.grid;
    const visited = new Uint8Array(cols * rows);
    const parent = new Int32Array(cols * rows).fill(-1);
    const goals = new Set<number>();
    const point = (side: EdgeSide, lane: number) => {
      const x = side === 'west' ? RUNUP - 1 : side === 'east' ? cols - RUNUP : lane;
      const y = side === 'north' ? RUNUP - 1 : side === 'south' ? rows - RUNUP : lane;
      return { x, y };
    };
    for (const side of SIDES) {
      const span = side === 'north' || side === 'south' ? cols : rows;
      if (internal.has(side)) {
        // One representative per open interval, not one path per tile.
        let start = -1;
        for (let lane = 0; lane <= span; lane += 1) {
          const p = point(side, lane);
          const open = lane < span && !solid(p.x, p.y);
          if (open && start < 0) start = lane;
          if (!open && start >= 0) {
            const center = Math.max(start, RUNUP - 1, Math.min(lane - 1, span - RUNUP, Math.floor((start + lane - 1) / 2)));
            const middle = point(side, center);
            goals.add(middle.y * cols + middle.x);
            start = -1;
          }
        }
      } else {
        for (const plan of external.filter((entry) => entry.side === side && entry.open)) {
          const p = point(side, plan.openingCenter);
          goals.add(p.y * cols + p.x);
        }
      }
    }
    for (let start = 0; start < cols * rows; start += 1) {
      if (visited[start] || solid(start % cols, Math.floor(start / cols))) continue;
      // Find the local component first. Then grow a tree from an interior
      // anchor so paths do not accidentally hug the unowned exterior seam.
      const component = [start];
      visited[start] = 1;
      for (let i = 0; i < component.length; i += 1) {
        const index = component[i]!;
        const x = index % cols;
        const y = Math.floor(index / cols);
        for (const [dx, dy] of NEIGHBORS) {
          const nx = x + dx;
          const ny = y + dy;
          const next = ny * cols + nx;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || visited[next] || solid(nx, ny)) continue;
          visited[next] = 1;
          component.push(next);
        }
      }
      const targets = component.filter((index) => goals.has(index));
      if (!targets.length || component.length < 25) return false;
      const inner = component.filter((index) => {
        const x = index % cols;
        const y = Math.floor(index / cols);
        return x >= RUNUP && x < cols - RUNUP && y >= RUNUP && y < rows - RUNUP;
      });
      if (!inner.length) return false;
      const root = inner.reduce((a, b) => {
        const distance = (n: number) => Math.abs(n % cols - cols / 2) + Math.abs(Math.floor(n / cols) - rows / 2);
        return distance(a) <= distance(b) ? a : b;
      });
      const route = [root];
      parent[root] = root;
      for (let i = 0; i < route.length; i += 1) {
        const index = route[i]!;
        const x = index % cols;
        const y = Math.floor(index / cols);
        for (const [dx, dy] of NEIGHBORS) {
          const nx = x + dx;
          const ny = y + dy;
          const next = ny * cols + nx;
          // Keep the backbone away from external edge cells; the existing
          // canonical entrance reservations own those lanes.
          if (nx < RUNUP - 1 || ny < RUNUP - 1 || nx >= cols - RUNUP + 1 || ny >= rows - RUNUP + 1 ||
              parent[next] !== -1 || solid(nx, ny)) continue;
          parent[next] = index;
          route.push(next);
        }
      }
      for (const target of targets) {
        if (parent[target] === -1) return false;
        let index = target;
        while (true) {
          const x = index % cols;
          const y = Math.floor(index / cols);
          for (let dy = -1; dy <= 1; dy += 1) {
            for (let dx = -1; dx <= 1; dx += 1) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= RUNUP && nx < cols - RUNUP && ny >= RUNUP && ny < rows - RUNUP && !solid(nx, ny)) {
                reserved.add(vectorKey({ x: nx, y: ny }));
              }
            }
          }
          const previous = parent[index]!;
          if (previous === index) break;
          index = previous;
        }
      }
    }
    return true;
  }
}
