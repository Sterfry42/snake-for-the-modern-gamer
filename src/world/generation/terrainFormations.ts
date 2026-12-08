import type { GridConfig } from '../../config/gameConfig.js';
import { vectorKey } from '../../core/math.js';
import { biomeCountsAs, type BiomeDefinition } from '../biomes.js';
import { formatRoomId, parseCoordinateRoomId } from '../roomAddress.js';
import { SeededBiomeMap, type BiomeMap } from './biomeMap.js';
import type { EdgeAccessPlan, EdgeSide } from './edgeAccess.js';
import { cellsForEdgeRunup } from './edgeAccess.js';
import type { WorldGenerationIdentity } from './worldGenerationIdentity.js';
import { hashChance, hashString } from './worldHash.js';
import { GeographyField, formationPalette, type GeographySample } from './geographyField.js';
import { areBiomesCompatible } from './biomeCompatibility.js';
import { TransitionContractResolver, type TransitionContract } from './transitionContracts.js';
import { validateTerrainRouteRows } from './terrainRouteValidation.js';

export type TerrainFormationKind =
  | 'outcrops'
  | 'mesa'
  | 'peninsula'
  | 'escarpment'
  | 'ridge'
  | 'spurs'
  | 'basin'
  | 'canyon'
  | 'mountain'
  | 'valley'
  | 'saddle'
  | 'meadow'
  | 'ravine'
  | 'basin-network'
  | 'caldera'
  | 'lake'
  | 'great-lake'
  | 'lake-network';

export interface TerrainFormationMetadata {
  id: string;
  kind: TerrainFormationKind;
  bounds: { left: number; top: number; width: number; height: number; z: number };
  rockiness: number;
  geography?: GeographySample;
  landscapeId?: string;
  /** Actual claimed rooms; bounds are only the enclosing rectangle. */
  roomIds?: readonly string[];
  watercourse?: boolean;
  island?: boolean;
  crossing?: boolean;
}

export interface TerrainFormationRoomPlan {
  metadata: TerrainFormationMetadata;
  solidCells: ReadonlySet<string>;
  waterCells?: ReadonlySet<string>;
  bridgeCells?: ReadonlySet<string>;
  islandCells?: ReadonlySet<string>;
  protectedCells: ReadonlySet<string>;
  internalSides: ReadonlySet<EdgeSide>;
  internalAccess: readonly EdgeAccessPlan[];
}

interface RegionalPlan {
  metadata: TerrainFormationMetadata;
  rooms: Map<string, () => TerrainFormationRoomPlan>;
}

const REGION_SIZE = 8;
// Workers construct a fresh RoomGenerator per job; reuse pure, bounded plans.
export interface FormationPlanningDiagnostics {
  regionId: string;
  attempts: Record<string, number>;
  accepted: Record<string, number>;
  rejected: Record<string, number>;
  elapsedMs: number;
  attemptedFootprints: Record<string, number>;
  acceptedFootprints: Record<string, number>;
  geometryMs: number;
  fallbackAccepted: number;
}

interface CachedRegion {
  plan: RegionalPlan | null;
  diagnostics: FormationPlanningDiagnostics;
}
const sharedPlans = new Map<string, CachedRegion>();
const MAX_SHARED_PLANS = 32;
const RUNUP = 5;
// Rock and water block movement; bridge decks and island land are protected open terrain.
const blockedMask = (value: number | undefined): boolean => value === 1 || value === 2;
const LOW: readonly TerrainFormationKind[] = ['outcrops', 'peninsula', 'mesa', 'basin'];
const HIGH: readonly TerrainFormationKind[] = [
  'escarpment',
  'ridge',
  'spurs',
  'basin',
  'canyon',
  'mountain',
  'mesa',
];
const NEIGHBORS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const SURROUNDING = [...NEIGHBORS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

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
  private readonly cache = new Map<string, CachedRegion>();
  private readonly field: GeographyField;
  private get modern(): boolean {
    return (this.identity.terrainVersion ?? 0) >= 2;
  }
  private get regionSize(): number {
    return this.modern ? 12 : REGION_SIZE;
  }

  constructor(
    private readonly grid: GridConfig,
    private readonly biomeMap: Pick<BiomeMap, 'getBiomeForRoomId'>,
    private readonly identity: WorldGenerationIdentity,
    private readonly canClaimRoom: (roomId: string) => boolean,
    private readonly edgeAccess: (roomId: string) => readonly EdgeAccessPlan[],
    private readonly generationKey?: string,
  ) {
    this.field = new GeographyField(identity, biomeMap);
  }

  resolve(roomId: string): TerrainFormationRoomPlan | undefined {
    return this.resolveRegion(roomId)?.plan?.rooms.get(roomId)?.();
  }

  hasFormation(roomId: string): boolean {
    return this.resolveRegion(roomId)?.plan?.rooms.has(roomId) ?? false;
  }

  private resolveRegion(roomId: string): CachedRegion | undefined {
    const coord = parseCoordinateRoomId(roomId);
    if (!coord || this.grid.cols < 24 || this.grid.rows < 22) return undefined;
    const rx = Math.floor(coord.x / this.regionSize);
    const ry = Math.floor(coord.y / this.regionSize);
    const key = formatRoomId({ x: rx, y: ry, z: coord.z });
    if (!this.cache.has(key)) {
      if (this.cache.size >= 24) {
        const oldest = this.cache.keys().next().value;
        if (oldest !== undefined) this.cache.delete(oldest);
      }
      const sharedKey =
        this.generationKey === undefined ? undefined : `${this.generationKey}:${key}`;
      let entry = sharedKey === undefined ? undefined : sharedPlans.get(sharedKey);
      if (entry === undefined) {
        const diagnostics: FormationPlanningDiagnostics = {
          regionId: key,
          attempts: {},
          accepted: {},
          rejected: {},
          elapsedMs: 0,
          attemptedFootprints: {},
          acceptedFootprints: {},
          geometryMs: 0,
          fallbackAccepted: 0,
        };
        const started = performance.now();
        const plan = this.planRegion(rx, ry, coord.z, diagnostics);
        diagnostics.elapsedMs = performance.now() - started;
        entry = { plan, diagnostics };
        if (sharedKey !== undefined) {
          if (sharedPlans.size >= MAX_SHARED_PLANS) {
            const oldest = sharedPlans.keys().next().value;
            if (oldest !== undefined) sharedPlans.delete(oldest);
          }
          sharedPlans.set(sharedKey, entry);
        }
      }
      this.cache.set(key, entry);
    }
    return this.cache.get(key);
  }

  diagnosticsFor(roomId: string): FormationPlanningDiagnostics | undefined {
    const coord = parseCoordinateRoomId(roomId);
    if (!coord) return undefined;
    const key = formatRoomId({
      x: Math.floor(coord.x / this.regionSize),
      y: Math.floor(coord.y / this.regionSize),
      z: coord.z,
    });
    return this.cache.get(key)?.diagnostics;
  }

  private planRegion(
    rx: number,
    ry: number,
    z: number,
    diagnostics: FormationPlanningDiagnostics,
  ): RegionalPlan | null {
    const increment = (counts: Record<string, number>, key: string) => {
      counts[key] = (counts[key] ?? 0) + 1;
    };
    const seed = `${this.identity.seed}:terrain:${rx},${ry},${z}`;
    const roll = hashString(`${seed}:presence`);
    const size = this.regionSize;
    const baseX = rx * size;
    const baseY = ry * size;
    let primary: RegionalPlan | null = null;
    let provisional:
      | { plan: RegionalPlan; kind: TerrainFormationKind; footprint: string; fallback: number }
      | undefined;
    const accept = (kind: TerrainFormationKind, footprint: string, fallback: number) => {
      increment(diagnostics.accepted, kind);
      increment(diagnostics.acceptedFootprints, footprint);
      if (fallback > 0) diagnostics.fallbackAccepted += 1;
    };
    let secondaryCount = 0;
    let secondaryAttempts = 0;
    for (let attempt = 0; attempt < (this.modern ? 48 : 12); attempt += 1) {
      if (this.modern && !primary && provisional && attempt >= 24) {
        primary = provisional.plan;
        accept(provisional.kind, provisional.footprint, provisional.fallback);
        provisional = undefined;
      }
      const h = (label: string) => hashString(`${seed}:${attempt}:${label}`);
      if (primary && ++secondaryAttempts > 24) break;
      const first = primary?.metadata.bounds;
      const side = h('cluster-side') % 4;
      const gap = h('cluster-gap') % 3;
      // A subordinate source starts near the primary mass rather than drawing
      // another unrelated anchor from the entire planning region.
      const ax = first
        ? Math.max(
            baseX,
            Math.min(
              baseX + size - 1,
              side === 0
                ? first.left - gap - 1
                : side === 1
                  ? first.left + first.width + gap
                  : first.left + (h('cluster-x') % first.width),
            ),
          )
        : baseX + (h('x') % size);
      const ay = first
        ? Math.max(
            baseY,
            Math.min(
              baseY + size - 1,
              side === 2
                ? first.top - gap - 1
                : side === 3
                  ? first.top + first.height + gap
                  : first.top + (h('cluster-y') % first.height),
            ),
          )
        : baseY + (h('y') % size);
      const biome = this.biomeMap.getBiomeForRoomId(formatRoomId({ x: ax, y: ay, z }));
      if (!eligible(biome)) {
        increment(diagnostics.rejected, 'anchor-biome');
        continue;
      }
      // Regional variation is shared by the whole formation, not rolled per room.
      const geography = this.modern ? this.field.sample(ax, ay, z) : undefined;
      const rockiness =
        geography?.rockiness ??
        Math.max(0, Math.min(100, (biome.rockiness ?? 25) + (h('bias') % 31) - 15));
      if (
        !primary &&
        !hashChance(roll, this.modern ? Math.min(95, 38 + rockiness * 0.9) : 12 + rockiness * 0.75)
      ) {
        increment(diagnostics.rejected, 'presence');
        continue;
      }
      const pool = primary
        ? relatedFamilies(primary.metadata.kind)
        : geography
          ? formationPalette(biome.id, geography)
          : h('family') % 100 < rockiness
            ? HIGH
            : LOW;
      const families =
        this.modern && !primary ? pool.filter((family) => family !== 'outcrops') : pool;
      const wetSite = geography && geography.moisture >= 42 && geography.relief < 67;
      const lakeRoll = h('water-family') % 100;
      const kind: TerrainFormationKind =
        wetSite && lakeRoll < (primary ? 22 : 13)
          ? lakeRoll < 3 && !primary
            ? 'great-lake'
            : lakeRoll < 7
              ? 'lake-network'
              : 'lake'
          : families[h('kind') % families.length]!;
      const lake = kind === 'lake' || kind === 'great-lake' || kind === 'lake-network';
      const length =
        3 + (h('length') % (this.modern ? (rockiness >= 45 ? 10 : 5) : rockiness >= 60 ? 3 : 2));
      let width =
        kind === 'outcrops'
          ? 2
          : kind === 'basin' || kind === 'mountain'
            ? 3 + (h('w') % 2)
            : length;
      let height =
        kind === 'outcrops'
          ? 2
          : kind === 'basin' || kind === 'mountain'
            ? width
            : 2 + (h('height') % 2);
      if (
        this.modern &&
        ['valley', 'ravine', 'basin-network', 'caldera', 'saddle', 'meadow'].includes(kind)
      ) {
        width = length;
        height = 3 + (h('depth') % 2);
      }
      if (this.modern && !primary) {
        if (kind === 'mountain') {
          width = 5 + (h('w') % 3);
          height = 3 + (h('depth') % 3);
        } else if (
          ['ridge', 'canyon', 'ravine', 'valley', 'escarpment', 'basin-network'].includes(kind)
        ) {
          width = Math.max(width, 5 + (h('major-length') % 4));
          height = Math.max(height, 3);
        }
      }
      if (primary) {
        width = 2 + (h('secondary-width') % 2);
        height = 2 + (h('secondary-height') % 2);
      }
      if (lake) {
        width = kind === 'great-lake' ? 4 + (h('lake-width') % 2) : 2 + (h('lake-width') % 2);
        height =
          kind === 'great-lake' ? 3 + (h('lake-height') % 2) : kind === 'lake-network' ? 3 : 2;
        if (primary) {
          width = Math.min(3, width);
          height = Math.min(3, height);
        }
      }
      const rotate = h('rotation') % 2 === 0;
      if (rotate) [width, height] = [height, width];
      const originalWidth = width;
      const originalHeight = height;
      for (let fallback = 0; fallback < (this.modern ? 3 : 1); fallback += 1) {
        width = Math.max(2, originalWidth - fallback * (rotate ? 1 : 2));
        height = Math.max(2, originalHeight - fallback * (rotate ? 2 : 1));
        if (
          fallback > 0 &&
          width === Math.max(2, originalWidth - (fallback - 1) * (rotate ? 1 : 2)) &&
          height === Math.max(2, originalHeight - (fallback - 1) * (rotate ? 2 : 1))
        )
          break;
        increment(diagnostics.attempts, kind);
        const footprint = `${kind}:${width}x${height}`;
        increment(diagnostics.attemptedFootprints, footprint);
        const left = Math.max(
          baseX,
          Math.min(first && side === 0 ? ax - width + 1 : ax, baseX + size - width),
        );
        const top = Math.max(
          baseY,
          Math.min(first && side === 2 ? ay - height + 1 : ay, baseY + size - height),
        );
        const bounds = { left, top, width, height, z };
        if (primary) {
          const first = primary.metadata.bounds;
          const dx = Math.max(0, left - first.left - first.width, first.left - left - width);
          const dy = Math.max(0, top - first.top - first.height, first.top - top - height);
          if (dx + dy > 3 || primary.rooms.size + width * height > size * size * 0.4) {
            increment(diagnostics.rejected, `${kind}:cluster-budget`);
            continue;
          }
        }
        let ids: string[] = [];
        let rejection: string | undefined;
        const irregular = this.modern && !primary && Math.max(width, height) >= 4;
        for (let y = top; y < top + height && (!rejection || irregular); y += 1) {
          for (let x = left; x < left + width; x += 1) {
            const id = formatRoomId({ x, y, z });
            const neighborBiome = this.biomeMap.getBiomeForRoomId(id);
            const compatible = this.modern
              ? eligible(neighborBiome) &&
                areBiomesCompatible(biome, neighborBiome).compatible &&
                !areBiomesCompatible(biome, neighborBiome).requiresTransition
              : neighborBiome.id === biome.id;
            if (
              (z === 0 && Math.max(Math.abs(x), Math.abs(y)) <= 2) ||
              !compatible ||
              primary?.rooms.has(id) ||
              !this.canClaimRoom(id)
            ) {
              rejection = !compatible
                ? 'biome'
                : primary?.rooms.has(id)
                  ? 'overlap'
                  : 'reserved-room';
              if (irregular) continue;
              break;
            }
            // Forest threshold strips are generated separately; leave their surroundings alone.
            if (
              (this.modern ? SURROUNDING : NEIGHBORS).some(
                ([dx, dy]) =>
                  this.biomeMap.getBiomeForRoomId(formatRoomId({ x: x + dx, y: y + dy, z })).id ===
                  'elderwood-maze',
              )
            ) {
              rejection = 'forest-threshold';
              if (irregular) continue;
              break;
            }
            ids.push(id);
          }
        }
        if (irregular) {
          ids = largestCompatibleComponent(ids, this.biomeMap, ax, ay, z);
          if (ids.length >= 9) {
            const target = Math.max(
              8,
              Math.ceil(ids.length * (0.74 + (h('growth-size') % 14) / 100)),
            );
            const cx = left + (width - 1) / 2;
            const cy = top + (height - 1) / 2;
            const remaining = new Set(ids);
            const score = (id: string) => {
              const c = parseCoordinateRoomId(id)!;
              const field = this.field.sample(c.x, c.y, z);
              const distance = Math.abs(c.x - cx) / width + Math.abs(c.y - cy) / height;
              return (
                (lake
                  ? field.moisture * 0.35 - field.relief * 0.45
                  : field.rockiness * 0.3 + field.relief * 0.2) -
                distance * 32 +
                (h(`growth:${id}`) % 13)
              );
            };
            const ranked = ids
              .map((id) => ({ id, score: score(id) }))
              .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
            const grown = [ranked[0]!.id];
            remaining.delete(grown[0]!);
            const frontier = new Set<string>();
            const addNeighbors = (id: string) => {
              const c = parseCoordinateRoomId(id)!;
              for (const [dx, dy] of NEIGHBORS) {
                const next = formatRoomId({ x: c.x + dx, y: c.y + dy, z });
                if (remaining.has(next)) frontier.add(next);
              }
            };
            addNeighbors(grown[0]!);
            while (grown.length < target && frontier.size) {
              const next = ranked.find((entry) => frontier.has(entry.id))!.id;
              frontier.delete(next);
              remaining.delete(next);
              grown.push(next);
              addNeighbors(next);
            }
            ids = grown;
          }
          const coords = ids.map((id) => parseCoordinateRoomId(id)!);
          const span = coords.length
            ? Math.max(
                Math.max(...coords.map((c) => c.x)) - Math.min(...coords.map((c) => c.x)) + 1,
                Math.max(...coords.map((c) => c.y)) - Math.min(...coords.map((c) => c.y)) + 1,
              )
            : 0;
          const minimum = ['mountain', 'basin-network', 'caldera', 'great-lake'].includes(kind)
            ? 8
            : 6;
          if (ids.length < minimum || span < 4 || ids.length < width * height * 0.4) {
            increment(diagnostics.rejected, `${kind}:${rejection ?? 'fragmented-footprint'}`);
            continue;
          }
          rejection = undefined;
          bounds.left = Math.min(...coords.map((c) => c.x));
          bounds.top = Math.min(...coords.map((c) => c.y));
          bounds.width = Math.max(...coords.map((c) => c.x)) - bounds.left + 1;
          bounds.height = Math.max(...coords.map((c) => c.y)) - bounds.top + 1;
        }
        if (rejection) {
          increment(diagnostics.rejected, `${kind}:${rejection}`);
          continue;
        }
        if (this.modern) {
          const members = new Set(ids);
          // A shared geographic mask may span compatible biomes, but must not
          // erase a specialized transition between any two actual neighbors.
          if (
            ids.some((id) => {
              const coord = parseCoordinateRoomId(id)!;
              const biome = this.biomeMap.getBiomeForRoomId(id);
              return NEIGHBORS.some(([dx, dy]) => {
                const neighbor = formatRoomId({ x: coord.x + dx, y: coord.y + dy, z });
                if (!members.has(neighbor)) return false;
                const compatibility = areBiomesCompatible(
                  biome,
                  this.biomeMap.getBiomeForRoomId(neighbor),
                );
                return !compatibility.compatible || Boolean(compatibility.requiresTransition);
              });
            })
          ) {
            increment(diagnostics.rejected, `${kind}:transition`);
            continue;
          }
        }
        if (
          this.modern &&
          !primary &&
          [
            'mountain',
            'ridge',
            'canyon',
            'ravine',
            'valley',
            'escarpment',
            'basin-network',
          ].includes(kind) &&
          ids.length < (kind === 'mountain' || kind === 'basin-network' ? 8 : 6)
        ) {
          increment(diagnostics.rejected, `${kind}:family-minimum`);
          continue;
        }
        const metadata: TerrainFormationMetadata = {
          id: `terrain:${rx},${ry},${z}:${h('id').toString(36)}`,
          kind,
          bounds,
          rockiness,
          ...(geography
            ? { geography, landscapeId: `landscape:${rx},${ry},${z}`, roomIds: ids }
            : {}),
        };
        const started = performance.now();
        const plan = this.buildPlan(metadata, ids, h, rotate, (reason) =>
          increment(diagnostics.rejected, `${kind}:${reason}`),
        );
        diagnostics.geometryMs += performance.now() - started;
        if (!plan) continue;
        if (!this.modern) {
          accept(kind, footprint, fallback);
          return plan;
        }
        if (!primary && plan.rooms.size < 10 && attempt < 24) {
          if (!provisional || plan.rooms.size > provisional.plan.rooms.size) {
            if (provisional) increment(diagnostics.rejected, `${provisional.kind}:superseded`);
            provisional = { plan, kind, footprint, fallback };
          } else increment(diagnostics.rejected, `${kind}:superseded`);
          break;
        }
        if (!primary && provisional) {
          if (provisional.plan.rooms.size > plan.rooms.size) {
            increment(diagnostics.rejected, `${kind}:superseded`);
            primary = provisional.plan;
            accept(provisional.kind, provisional.footprint, provisional.fallback);
            provisional = undefined;
            break;
          }
          increment(diagnostics.rejected, `${provisional.kind}:superseded`);
          provisional = undefined;
        }
        accept(kind, footprint, fallback);
        if (primary) {
          for (const [id, room] of plan.rooms) primary.rooms.set(id, room);
          secondaryCount += 1;
          if (secondaryCount >= 3) return primary;
          break;
        }
        primary = plan;
        break;
      }
    }
    if (!primary && provisional) {
      accept(provisional.kind, provisional.footprint, provisional.fallback);
      return provisional.plan;
    }
    return primary;
  }

  private buildPlan(
    metadata: TerrainFormationMetadata,
    ids: readonly string[],
    hash: (label: string) => number,
    rotate: boolean,
    reject: (reason: string) => void,
  ): RegionalPlan | null {
    const { bounds, kind, rockiness } = metadata;
    const lake = kind === 'lake' || kind === 'great-lake' || kind === 'lake-network';
    const { cols, rows } = this.grid;
    const w = bounds.width * cols;
    const h = bounds.height * rows;
    const mask = new Uint8Array(w * h);
    const members = new Set(ids);
    const memberAt = (x: number, y: number) =>
      members.has(formatRoomId({ x: bounds.left + x, y: bounds.top + y, z: bounds.z }));
    // A stepped contour is made from chunky rectangular blocks, never diagonal collision.
    const step = metadata.geography
      ? 3 + Math.floor((100 - metadata.geography.ruggedness) / 25)
      : 4 + (hash('step') % 3);
    const uSize = rotate ? h : w;
    const vSize = rotate ? w : h;
    const baseThickness = 0.17 + rockiness * 0.0014;
    const corners = metadata.geography
      ? [
          this.field.sample(bounds.left, bounds.top, bounds.z),
          this.field.sample(bounds.left + bounds.width, bounds.top, bounds.z),
          this.field.sample(bounds.left, bounds.top + bounds.height, bounds.z),
          this.field.sample(bounds.left + bounds.width, bounds.top + bounds.height, bounds.z),
        ]
      : undefined;
    const contourCache = new Map<string, Float64Array>();
    const wobble = (u: number, label: string) => {
      let samples = contourCache.get(label);
      if (!samples) {
        const count = Math.ceil(Math.max(w, h) / (step * 3));
        samples = Float64Array.from(
          { length: count },
          (_, i) => ((hash(`${label}:${i}`) % 5) - 2) * 0.025,
        );
        contourCache.set(label, samples);
      }
      return samples[Math.floor(u / (step * 3))]!;
    };
    const modern = Boolean(metadata.geography);
    const reliefBias = metadata.geography ? (metadata.geography.relief - 50) * 0.0005 : 0;
    const hasBranches = modern && ['mountain', 'ridge', 'spurs', 'escarpment'].includes(kind);
    const canyonPhase = kind === 'canyon' && modern ? (hash('canyon-phase') % 628) / 100 : 0;
    const thicknessAt = (x: number, y: number) => {
      const blend = corners
        ? (corners[0]!.rockiness * (1 - x / w) + (corners[1]!.rockiness * x) / w) * (1 - y / h) +
          ((corners[2]!.rockiness * (1 - x / w) + (corners[3]!.rockiness * x) / w) * y) / h
        : rockiness;
      return baseThickness + (blend - rockiness) * 0.001 + reliefBias;
    };
    const blockShape = (u: number, v: number) => {
      const a = u / uSize;
      const b = v / vSize;
      const center = 0.5 + wobble(u, 'center');
      const dist = Math.abs(b - center);
      const dx = Math.abs(a - 0.5);
      // A stepped thickness gradient produces foothills at the ends of long masses.
      const taper = Math.min(1, Math.max(0, (a - 0.02) / 0.16), Math.max(0, (0.98 - a) / 0.16));
      return (thick: number) => {
        let solid = false;
        switch (kind) {
          case 'lake':
          case 'great-lake':
          case 'lake-network': {
            const ripple = wobble(u, 'shore') + wobble(v, 'shore-cross');
            const oval = ((a - 0.5) / 0.36) ** 2 + ((b - center) / 0.3) ** 2;
            const lobeA = ((a - 0.31) / 0.23) ** 2 + ((b - 0.43) / 0.26) ** 2;
            const lobeB = ((a - 0.68) / 0.24) ** 2 + ((b - 0.57) / 0.24) ** 2;
            solid =
              kind === 'lake-network'
                ? lobeA < 1 + ripple || lobeB < 1 + ripple || (a > 0.29 && a < 0.71 && dist < 0.065)
                : oval < 1 + ripple * 4;
            break;
          }
          case 'outcrops':
            solid =
              (Math.abs(a - 0.27) < 0.13 && Math.abs(b - 0.34) < 0.16) ||
              (Math.abs(a - 0.71) < 0.16 && Math.abs(b - 0.68) < 0.19);
            break;
          case 'mesa':
            solid =
              dx < 0.31 &&
              dist < thick + wobble(u, 'mesa') &&
              !(a > 0.52 && b < center - 0.05 && a < 0.64);
            break;
          case 'peninsula':
            solid = a < 0.76 && a > 0.04 && dist < thick * (1.35 - a) + wobble(u, 'peninsula');
            break;
          case 'escarpment':
            solid =
              a > 0.05 &&
              a < 0.94 &&
              b > 0.2 + wobble(u, 'face') &&
              b < 0.2 + thick * taper + wobble(u, 'back');
            break;
          case 'ridge':
            solid = a > 0.045 && a < 0.95 && dist < thick * 0.62 * taper + wobble(u, 'ridge');
            break;
          case 'spurs':
            solid =
              a > 0.07 &&
              a < 0.93 &&
              (dist < thick * 0.48 * taper ||
                (Math.floor(a * 6) % 2 === 0 && b > center && b < center + thick * 1.45 * taper));
            break;
          case 'basin': {
            const outer = dx < 0.34 + wobble(u, 'outer') && dist < 0.34;
            const inner = dx < 0.21 && dist < 0.2;
            // An opening wider than a typical classic obstacle leads to the hollow.
            const mouth = a > 0.48 && a < 0.62 && b >= center;
            solid = outer && !inner && !mouth;
            break;
          }
          case 'canyon': {
            if (!modern) {
              solid =
                a > 0.06 &&
                a < 0.94 &&
                ((b > 0.1 && b < center - 0.14) || (b > center + 0.14 && b < 0.9));
              break;
            }
            const axis =
              0.5 +
              0.055 * Math.sin(a * Math.PI * 3 + canyonPhase) +
              wobble(u, 'canyon-axis') * 0.55;
            const gap =
              0.12 +
              0.035 * Math.sin(a * Math.PI * 5 + canyonPhase) +
              wobble(u, 'canyon-gap') * 0.35;
            const outerA = 0.1 + (1 - taper) * 0.15 + wobble(u, 'canyon-north') * 1.6;
            const outerB = 0.9 - (1 - taper) * 0.15 + wobble(u, 'canyon-south') * 1.6;
            const ravine =
              (Math.abs(a - 0.26) < 0.025 && b < axis - gap && b > axis - gap - 0.09) ||
              (Math.abs(a - 0.73) < 0.035 && b > axis + gap && b < axis + gap + 0.1);
            solid =
              a > 0.04 &&
              a < 0.96 &&
              !ravine &&
              ((b > outerA && b < axis - gap) || (b > axis + gap && b < outerB));
            break;
          }
          case 'valley':
          case 'ravine':
          case 'meadow':
          case 'saddle':
          case 'basin-network':
          case 'caldera':
            solid = composedLandscape(kind, a, b, center, thick, taper, wobble(u, 'mass'));
            break;
          case 'mountain':
            solid =
              dx < 0.4 &&
              dist < 0.34 - dx * 0.3 + wobble(u, 'mass') &&
              !(a > 0.42 && a < 0.57) &&
              !(b > center && b < center + 0.09 && a > 0.57);
            break;
        }
        if (hasBranches) {
          // Secondary outcrops and branches belong to the same landscape, with
          // a common alignment and a taper toward the exterior foothills.
          const branch =
            a > 0.15 &&
            a < 0.85 &&
            Math.floor(a * 7) % 3 === 1 &&
            b > center &&
            b < center + thick * 1.25 * taper;
          const satellite =
            (Math.abs(a - 0.19) < 0.065 && Math.abs(b - 0.77) < 0.085) ||
            (Math.abs(a - 0.81) < 0.08 && Math.abs(b - 0.18) < 0.07);
          solid = (solid || branch || satellite) && !(kind === 'mountain' && a > 0.42 && a < 0.57);
        }
        return solid;
      };
    };
    for (let by = Math.floor(RUNUP / step) * step; by < h - RUNUP; by += step) {
      const top = Math.max(by, RUNUP);
      const bottom = Math.min(by + step, h - RUNUP);
      for (let bx = Math.floor(RUNUP / step) * step; bx < w - RUNUP; bx += step) {
        const left = Math.max(bx, RUNUP);
        const right = Math.min(bx + step, w - RUNUP);
        const u = (rotate ? by : bx) + step / 2;
        const v = (rotate ? bx : by) + step / 2;
        const solidAt = blockShape(u, v);
        const a = thicknessAt(left, top);
        const b = thicknessAt(right - 1, top);
        const c = thicknessAt(left, bottom - 1);
        const d = thicknessAt(right - 1, bottom - 1);
        // Thickness is bilinear within the block and can only expand its
        // solid cells. Sample individual cells only across the contour.
        const margin = Number.EPSILON * 8;
        if (!solidAt(Math.max(a, b, c, d) + margin)) continue;
        if (solidAt(Math.min(a, b, c, d) - margin)) {
          for (let y = top; y < bottom; y += 1) mask.fill(1, y * w + left, y * w + right);
          continue;
        }
        for (let y = top; y < bottom; y += 1) {
          for (let x = left; x < right; x += 1) {
            if (solidAt(thicknessAt(x, y))) mask[y * w + x] = 1;
          }
        }
      }
    }

    // Canonical seams: a lane is either open with five safe tiles on BOTH
    // sides, or blocked on both sides. Close intersecting strips to a fixed point
    // so perpendicular crossings at a four-room corner cannot contradict each other.
    if (metadata.geography) {
      normalizeLandscapeSeams(mask, w, h, cols, rows);
      if (ids.length !== bounds.width * bounds.height) {
        // A missing room never owns rock or a seam. Open the complete corner
        // block when any of its four owners is absent, then clear exposed rims.
        const clear = (left: number, top: number, width: number, height: number) => {
          for (let y = top; y < top + height; y += 1)
            mask.fill(0, y * w + left, y * w + left + width);
        };
        for (let ry = 0; ry < bounds.height; ry += 1) {
          for (let rx = 0; rx < bounds.width; rx += 1) {
            const x = rx * cols;
            const y = ry * rows;
            if (!memberAt(rx, ry)) {
              clear(x, y, cols, rows);
              continue;
            }
            if (!memberAt(rx - 1, ry)) clear(x, y, RUNUP, rows);
            if (!memberAt(rx + 1, ry)) clear(x + cols - RUNUP, y, RUNUP, rows);
            if (!memberAt(rx, ry - 1)) clear(x, y, cols, RUNUP);
            if (!memberAt(rx, ry + 1)) clear(x, y + rows - RUNUP, cols, RUNUP);
          }
        }
        for (let ry = 1; ry < bounds.height; ry += 1) {
          for (let rx = 1; rx < bounds.width; rx += 1) {
            if (
              ![
                memberAt(rx, ry),
                memberAt(rx - 1, ry),
                memberAt(rx, ry - 1),
                memberAt(rx - 1, ry - 1),
              ].every(Boolean)
            ) {
              clear(rx * cols - RUNUP, ry * rows - RUNUP, RUNUP * 2, RUNUP * 2);
            }
          }
        }
      }
    } else {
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
    }
    if (lake) {
      // Normalize as binary obstacle geometry first, then mark it as water.
      for (let i = 0; i < mask.length; i += 1) if (mask[i]) mask[i] = 2;
      const first = mask.indexOf(2);
      if (first < 0) {
        reject('empty-lake');
        return null;
      }
      const seen = new Uint8Array(mask.length);
      const queue = [first];
      seen[first] = 1;
      for (let i = 0; i < queue.length; i += 1) {
        const index = queue[i]!;
        const x = index % w,
          y = Math.floor(index / w);
        for (const [dx, dy] of NEIGHBORS) {
          const nx = x + dx,
            ny = y + dy,
            n = ny * w + nx;
          if (nx < 0 || nx >= w || ny >= h || seen[n] || mask[n] !== 2) continue;
          seen[n] = 1;
          queue.push(n);
        }
      }
      if (queue.length !== mask.reduce((count, value) => count + Number(value === 2), 0)) {
        reject('disconnected-water');
        return null;
      }
      const base = this.projectMask({ ...metadata, watercourse: true }, ids, mask, reject);
      if (!base) return null;
      if (hash('island-roll') % 100 < 45) {
        const island = this.addLakeIsland(mask, w, h, hash('island-site'));
        if (island && this.validWaterSeams(island, w, h, memberAt)) {
          const plan = this.projectMask(
            { ...metadata, watercourse: true, island: true, crossing: true },
            ids,
            island,
            () => undefined,
          );
          if (plan) return plan;
        }
      }
      const crossing =
        hash('lake-crossing') % 100 < 35
          ? this.addWaterCrossing(mask, w, h, hash('lake-crossing-site'))
          : undefined;
      return crossing && this.validWaterSeams(crossing, w, h, memberAt)
        ? (this.projectMask(
            { ...metadata, watercourse: true, crossing: true },
            ids,
            crossing,
            () => undefined,
          ) ?? base)
        : base;
    }
    const dry = this.projectMask(metadata, ids, mask, reject);
    if (
      !dry ||
      !metadata.geography ||
      metadata.geography.moisture < 30 ||
      ids.length < 6 ||
      !['valley', 'ravine', 'canyon', 'basin-network', 'meadow'].includes(kind)
    )
      return dry;
    // Optional valley hydrology is validated by the same full regional and
    // per-room route checks as rock. An unsafe wet candidate stays dry.
    const wet = this.valleyChannel(mask, bounds, memberAt, rotate, hash('watercourse'));
    if (!wet || !this.validWaterSeams(wet, w, h, memberAt)) return dry;
    const base = this.projectMask({ ...metadata, watercourse: true }, ids, wet, () => undefined);
    if (!base) return dry;
    const crossing = this.addWaterCrossing(wet, w, h, hash('valley-crossing-site'));
    return crossing && this.validWaterSeams(crossing, w, h, memberAt)
      ? (this.projectMask(
          { ...metadata, watercourse: true, crossing: true },
          ids,
          crossing,
          () => undefined,
        ) ?? base)
      : base;
  }

  private valleyChannel(
    rock: Uint8Array,
    bounds: TerrainFormationMetadata['bounds'],
    memberAt: (x: number, y: number) => boolean,
    rotate: boolean,
    salt: number,
  ): Uint8Array | undefined {
    const { cols, rows } = this.grid;
    const w = bounds.width * cols;
    const h = bounds.height * rows;
    const length = rotate ? h : w;
    const span = rotate ? w : h;
    const alongRoom = rotate ? rows : cols;
    const acrossRoom = rotate ? cols : rows;
    const cell = (u: number, v: number) => (rotate ? { x: v, y: u } : { x: u, y: v });
    const valid = (u: number, v: number) => {
      const { x, y } = cell(u, v);
      if (x < 0 || y < 0 || x >= w || y >= h || rock[y * w + x]) return false;
      const rx = Math.floor(x / cols);
      const ry = Math.floor(y / rows);
      if (!memberAt(rx, ry)) return false;
      return (
        (x % cols >= RUNUP || memberAt(rx - 1, ry)) &&
        (x % cols < cols - RUNUP || memberAt(rx + 1, ry)) &&
        (y % rows >= RUNUP || memberAt(rx, ry - 1)) &&
        (y % rows < rows - RUNUP || memberAt(rx, ry + 1))
      );
    };
    const lanes = Array.from({ length: span - 2 * (RUNUP + 1) }, (_, n) => n + RUNUP + 1)
      .filter((v) => v % acrossRoom >= RUNUP + 1 && v % acrossRoom < acrossRoom - RUNUP - 1)
      .sort(
        (a, b) => Math.abs(a - span / 2) - Math.abs(b - span / 2) || (salt % 2 ? a - b : b - a),
      );
    let best: { lane: number; start: number; end: number } | undefined;
    for (const lane of lanes) {
      let start = -1;
      for (let u = RUNUP + 1; u < length - RUNUP; u += 1) {
        const clear = u < length - RUNUP - 1 && [-1, 0, 1].every((dv) => valid(u, lane + dv));
        if (clear && start < 0) start = u;
        if (clear || start < 0) continue;
        let a = start;
        let b = u - 1;
        while (a <= b && (a % alongRoom < RUNUP + 1 || a % alongRoom >= alongRoom - RUNUP - 1))
          a += 1;
        while (b >= a && (b % alongRoom < RUNUP + 1 || b % alongRoom >= alongRoom - RUNUP - 1))
          b -= 1;
        if (b - a >= alongRoom && (!best || b - a > best.end - best.start))
          best = { lane, start: a, end: b };
        start = -1;
      }
    }
    if (!best) return undefined;
    const wet = rock.slice();
    let previous = best.lane;
    for (let u = best.start; u <= best.end; u += 1) {
      // Preserve straight five-tile seam leads, bend only in the interior.
      const within = u % alongRoom;
      const envelope = Math.max(
        0,
        Math.min(1, (within - RUNUP) / 4, (alongRoom - RUNUP - 1 - within) / 4),
      );
      const desired = best.lane + Math.round(3 * envelope * Math.sin(u * 0.19 + (salt % 7)));
      const candidates = [desired, best.lane].filter(
        (v) => v % acrossRoom >= RUNUP + 1 && v % acrossRoom < acrossRoom - RUNUP - 1,
      );
      const lane = candidates.find((v) => {
        for (
          let cross = Math.min(v, previous) - 1;
          cross <= Math.max(v, previous) + 1;
          cross += 1
        ) {
          if (!valid(u, cross)) return false;
        }
        return true;
      });
      if (lane === undefined) return undefined;
      for (let v = Math.min(lane, previous) - 1; v <= Math.max(lane, previous) + 1; v += 1) {
        const { x, y } = cell(u, v);
        wet[y * w + x] = 2;
      }
      previous = lane;
    }
    return wet;
  }

  /** Reject a proposed change if it violates any owned internal seam. */
  private validWaterSeams(
    mask: Uint8Array,
    w: number,
    h: number,
    memberAt: (x: number, y: number) => boolean,
  ): boolean {
    const { cols, rows } = this.grid;
    for (let y = 0; y < h; y += 1) {
      for (let x = cols; x < w; x += cols) {
        if (
          !memberAt(x / cols - 1, Math.floor(y / rows)) ||
          !memberAt(x / cols, Math.floor(y / rows))
        )
          continue;
        const a = mask[y * w + x - 1],
          b = mask[y * w + x];
        if (blockedMask(a) !== blockedMask(b) || (a === 2) !== (b === 2)) return false;
        if (!blockedMask(a))
          for (let d = 0; d < RUNUP; d += 1) {
            if (blockedMask(mask[y * w + x - 1 - d]) || blockedMask(mask[y * w + x + d]))
              return false;
          }
      }
    }
    for (let y = rows; y < h; y += rows) {
      for (let x = 0; x < w; x += 1) {
        if (
          !memberAt(Math.floor(x / cols), y / rows - 1) ||
          !memberAt(Math.floor(x / cols), y / rows)
        )
          continue;
        const a = mask[(y - 1) * w + x],
          b = mask[y * w + x];
        if (blockedMask(a) !== blockedMask(b) || (a === 2) !== (b === 2)) return false;
        if (!blockedMask(a))
          for (let d = 0; d < RUNUP; d += 1) {
            if (blockedMask(mask[(y - 1 - d) * w + x]) || blockedMask(mask[(y + d) * w + x]))
              return false;
          }
      }
    }
    return true;
  }

  /** A five-wide crossing spans only water, with five dry landing tiles
   * at each end. It can cross room boundaries along its length. */
  private addWaterCrossing(
    mask: Uint8Array,
    w: number,
    h: number,
    salt: number,
  ): Uint8Array | undefined {
    const { cols, rows } = this.grid;
    const candidates: Array<{ cells: number[]; landings: number[]; score: number }> = [];
    for (const rotate of [false, true]) {
      const length = rotate ? h : w,
        span = rotate ? w : h;
      const crossRoom = rotate ? cols : rows;
      const index = (u: number, v: number) => (rotate ? u * w + v : v * w + u);
      for (let v = RUNUP + 2; v < span - RUNUP - 2; v += 3) {
        if (v % crossRoom < RUNUP + 2 || v % crossRoom >= crossRoom - RUNUP - 2) continue;
        const stripe = (u: number) => [-2, -1, 0, 1, 2].map((d) => mask[index(u, v + d)]);
        let u = RUNUP;
        while (u < length - RUNUP) {
          if (!stripe(u).every((tile) => tile === 2)) {
            u += 1;
            continue;
          }
          const start = u;
          while (u < length - RUNUP && stripe(u).every((tile) => tile === 2)) u += 1;
          if (u - start < 3 || u - start > 48 || start < RUNUP || u + RUNUP > length) continue;
          if (
            !Array.from(
              { length: RUNUP },
              (_, d) =>
                stripe(start - 1 - d).every((tile) => tile === 0) &&
                stripe(u + d).every((tile) => tile === 0),
            ).every(Boolean)
          )
            continue;
          const cells: number[] = [];
          for (let x = start; x < u; x += 1)
            for (let dv = -2; dv <= 2; dv += 1) cells.push(index(x, v + dv));
          const landings: number[] = [];
          for (let d = 0; d < RUNUP; d += 1)
            for (let dv = -2; dv <= 2; dv += 1) {
              landings.push(index(start - 1 - d, v + dv), index(u + d, v + dv));
            }
          candidates.push({
            cells,
            landings,
            score:
              Math.abs(u - start - 12) + (hashString(`${salt}:${rotate}:${start}:${v}`) % 17) / 4,
          });
        }
      }
    }
    const choice = candidates.sort((a, b) => a.score - b.score)[0];
    if (!choice) return undefined;
    const result = mask.slice();
    for (const index of choice.cells) result[index] = 3;
    for (const index of choice.landings) result[index] = 5;
    return result;
  }

  /** A small island and its bridge are accepted atomically, never isolated. */
  private addLakeIsland(
    mask: Uint8Array,
    w: number,
    h: number,
    salt: number,
  ): Uint8Array | undefined {
    const { cols, rows } = this.grid;
    const candidates: Array<{ x: number; y: number; score: number }> = [];
    const water = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 2;
    for (let y = 8; y < h - 8; y += 3) {
      for (let x = 8; x < w - 8; x += 3) {
        // Island itself stays away from room seams; its access deck may span them.
        if (x % cols < 8 || x % cols >= cols - 8 || y % rows < 8 || y % rows >= rows - 8) continue;
        let fits = true;
        for (let dy = -5; dy <= 5 && fits; dy += 1)
          for (let dx = -5; dx <= 5; dx += 1) {
            if (!water(x + dx, y + dy)) {
              fits = false;
              break;
            }
          }
        if (fits) candidates.push({ x, y, score: hashString(`${salt}:${x}:${y}`) });
      }
    }
    candidates.sort((a, b) => a.score - b.score);
    for (const { x, y } of candidates.slice(0, 12)) {
      for (const [dx, dy] of NEIGHBORS) {
        const lane = (u: number, v: number) => ({ x: x + dx * u + dy * v, y: y + dy * u + dx * v });
        const stripe = (u: number, kind: number) =>
          [-2, -1, 0, 1, 2].every((v) => {
            const p = lane(u, v);
            return p.x >= 0 && p.y >= 0 && p.x < w && p.y < h && mask[p.y * w + p.x] === kind;
          });
        let end = 4;
        while (end < 48 && stripe(end, 2)) end += 1;
        if (
          end < 6 ||
          end >= 48 ||
          !Array.from({ length: RUNUP }, (_, d) => stripe(end + d, 0)).every(Boolean)
        )
          continue;
        const result = mask.slice();
        for (let oy = -3; oy <= 3; oy += 1)
          for (let ox = -3; ox <= 3; ox += 1) {
            if (Math.abs(ox) + Math.abs(oy) <= 5) result[(y + oy) * w + x + ox] = 4;
          }
        for (let u = 3; u < end; u += 1)
          for (let v = -2; v <= 2; v += 1) {
            const p = lane(u, v);
            result[p.y * w + p.x] = 3;
          }
        for (let u = end; u < end + RUNUP; u += 1)
          for (let v = -2; v <= 2; v += 1) {
            const p = lane(u, v);
            result[p.y * w + p.x] = 5;
          }
        return result;
      }
    }
    return undefined;
  }

  private projectMask(
    metadata: TerrainFormationMetadata,
    ids: readonly string[],
    mask: Uint8Array,
    reject: (reason: string) => void,
  ): RegionalPlan | null {
    const { bounds } = metadata;
    const { cols, rows } = this.grid;
    const w = bounds.width * cols;
    const h = bounds.height * rows;
    const members = new Set(ids);
    const memberAt = (x: number, y: number) =>
      members.has(formatRoomId({ x: bounds.left + x, y: bounds.top + y, z: bounds.z }));
    // Reject disconnected hollows, excessive occupancy and featureless candidates.
    const claimed = new Uint8Array(w * h);
    const area = ids.length * cols * rows;
    const blockedPerRoom = new Uint32Array(ids.length);
    const openRoomRows = cols <= 32 ? new Uint32Array(ids.length * rows) : undefined;
    let openCount = 0;
    let start = -1;
    const coordinates = ids.map((id) => parseCoordinateRoomId(id)!);
    for (const [roomIndex, coord] of coordinates.entries()) {
      const ox = (coord.x - bounds.left) * cols;
      const oy = (coord.y - bounds.top) * rows;
      let blocked = 0;
      for (let y = 0; y < rows; y += 1) {
        const offset = (oy + y) * w + ox;
        let rowBits = 0;
        for (let x = 0; x < cols; x += 1) {
          const index = offset + x;
          if (blockedMask(mask[index])) {
            blocked += 1;
          } else {
            claimed[index] = 1;
            rowBits |= 1 << x;
            if (start === -1) start = index;
          }
        }
        if (openRoomRows) openRoomRows[roomIndex * rows + y] = rowBits;
      }
      blockedPerRoom[roomIndex] = blocked;
      openCount += cols * rows - blocked;
    }
    if (start === -1 || openCount < area * 0.48 || openCount > area * 0.94) {
      reject('occupancy');
      return null;
    }
    // Flood contiguous row spans. Adjacent spans reach the same orthogonally
    // connected cells as a tile queue with much less queue traffic.
    const spans: Array<{ first: number; last: number; rowStart: number }> = [];
    let reached = 0;
    const visitSpan = (index: number, rowStart: number) => {
      let first = index;
      let last = index;
      while (first > rowStart && claimed[first - 1]) first -= 1;
      while (last + 1 < rowStart + w && claimed[last + 1]) last += 1;
      claimed.fill(0, first, last + 1);
      reached += last - first + 1;
      spans.push({ first, last, rowStart });
      return last;
    };
    visitSpan(start, start - (start % w));
    for (let i = 0; i < spans.length; i += 1) {
      const { first, last, rowStart } = spans[i]!;
      if (rowStart > 0) {
        for (let index = first - w; index <= last - w; index += 1) {
          if (claimed[index]) index = visitSpan(index, rowStart - w);
        }
      }
      if (rowStart + w < claimed.length) {
        for (let index = first + w; index <= last + w; index += 1) {
          if (claimed[index]) index = visitSpan(index, rowStart + w);
        }
      }
    }
    if (reached !== openCount) {
      reject('disconnected');
      return null;
    }

    const rooms: RegionalPlan['rooms'] = new Map();
    for (const [roomIndex, coord] of coordinates.entries()) {
      const roomId = ids[roomIndex]!;
      const ox = (coord.x - bounds.left) * cols;
      const oy = (coord.y - bounds.top) * rows;
      const internalSides = new Set<EdgeSide>();
      const rx = coord.x - bounds.left;
      const ry = coord.y - bounds.top;
      if (memberAt(rx - 1, ry)) internalSides.add('west');
      if (memberAt(rx + 1, ry)) internalSides.add('east');
      if (memberAt(rx, ry - 1)) internalSides.add('north');
      if (memberAt(rx, ry + 1)) internalSides.add('south');
      const tileAt = (x: number, y: number) => mask[(oy + y) * w + ox + x];
      const local = (x: number, y: number) => blockedMask(tileAt(x, y));
      const west = internalSides.has('west');
      const east = internalSides.has('east');
      const north = internalSides.has('north');
      const south = internalSides.has('south');
      const outsideRunup = (x: number, y: number) =>
        (!west && x < RUNUP) ||
        (!east && x >= cols - RUNUP) ||
        (!north && y < RUNUP) ||
        (!south && y >= rows - RUNUP);
      const blockedCount = blockedPerRoom[roomIndex]!;
      if (blockedCount > cols * rows * 0.74) {
        reject('room-occupancy');
        return null;
      }
      const oldAccess = this.edgeAccess(roomId);
      const external = oldAccess.filter((plan) => !internalSides.has(plan.side));
      const internalAccess = this.internalOpenings(local, internalSides);
      const access = [...external, ...internalAccess];
      // With no blockers, every in-bounds entrance reaches the same open
      // interior. Its route only needs to be traced when the room is projected.
      const goals = this.routeGoals(access);
      let validRoutes: boolean;
      if (!blockedCount) {
        validRoutes = this.openRoomHasRoutes(goals);
      } else if (openRoomRows) {
        const openRows = openRoomRows.subarray(roomIndex * rows, (roomIndex + 1) * rows);
        validRoutes = validateTerrainRouteRows(openRows, goals, cols, RUNUP);
      } else {
        validRoutes = this.reserveRoutes(local, goals);
      }
      if (!validRoutes) {
        reject('maneuverability');
        return null;
      }
      // Placement queries need membership alone. Materialize tile keys only
      // when a room consumer asks for this validated projection.
      let projection: TerrainFormationRoomPlan | undefined;
      rooms.set(roomId, () => {
        if (projection) return projection;
        const solidCells = new Set<string>();
        const waterCells = new Set<string>();
        const bridgeCells = new Set<string>();
        const islandCells = new Set<string>();
        const protectedCells = new Set<string>();
        for (let y = 0; y < rows; y += 1) {
          for (let x = 0; x < cols; x += 1) {
            const tile = tileAt(x, y);
            const internalRunup =
              (west && x < RUNUP) ||
              (east && x >= cols - RUNUP) ||
              (north && y < RUNUP) ||
              (south && y >= rows - RUNUP);
            if (!tile && !(internalRunup && (metadata.geography || !outsideRunup(x, y)))) continue;
            const key = vectorKey({ x, y });
            protectedCells.add(key);
            if (tile === 1) solidCells.add(key);
            if (tile === 2) waterCells.add(key);
            if (tile === 3) bridgeCells.add(key);
            if (tile === 4) islandCells.add(key);
          }
        }
        for (const plan of oldAccess) {
          for (const key of cellsForEdgeRunup(this.grid, plan)) {
            const [x = 0, y = 0] = key.split(',').map(Number);
            if ((!internalSides.has(plan.side) || outsideRunup(x, y)) && !local(x, y)) {
              protectedCells.add(key);
            }
          }
        }
        this.reserveRoutes(local, goals, protectedCells);
        projection = {
          metadata,
          solidCells,
          ...(waterCells.size ? { waterCells } : {}),
          ...(bridgeCells.size ? { bridgeCells } : {}),
          ...(islandCells.size ? { islandCells } : {}),
          protectedCells,
          internalSides,
          internalAccess,
        };
        return projection;
      });
    }
    return { metadata, rooms };
  }

  private internalOpenings(
    solid: (x: number, y: number) => boolean,
    internal: ReadonlySet<EdgeSide>,
  ): EdgeAccessPlan[] {
    const { cols, rows } = this.grid;
    const access: EdgeAccessPlan[] = [];
    for (const side of internal) {
      const span = side === 'north' || side === 'south' ? cols : rows;
      let start = -1;
      for (let lane = 0; lane <= span; lane += 1) {
        const x = side === 'west' ? 0 : side === 'east' ? cols - 1 : lane;
        const y = side === 'north' ? 0 : side === 'south' ? rows - 1 : lane;
        const open = lane < span && !solid(x, y);
        if (open && start < 0) start = lane;
        if (!open && start >= 0) {
          const first = Math.max(start, RUNUP);
          const end = Math.min(lane, span - RUNUP);
          if (end - first >= 3) {
            access.push({
              side,
              open: true,
              openingCenter: first + Math.floor((end - first) / 2),
              openingWidth: end - first,
              runupDepth: RUNUP,
              reason: 'normalExit',
            });
          }
          start = -1;
        }
      }
    }
    return access;
  }

  private routeGoals(access: readonly EdgeAccessPlan[]): Array<{ x: number; y: number }> {
    const { cols, rows } = this.grid;
    return access
      .filter((plan) => plan.open)
      .map(({ openingCenter, side }) => ({
        x: side === 'west' ? RUNUP - 2 : side === 'east' ? cols - RUNUP + 1 : openingCenter,
        y: side === 'north' ? RUNUP - 2 : side === 'south' ? rows - RUNUP + 1 : openingCenter,
      }));
  }

  private openRoomHasRoutes(goals: readonly { x: number; y: number }[]): boolean {
    const { cols, rows } = this.grid;
    return (
      goals.length > 0 &&
      goals.every(
        ({ x, y }) =>
          Number.isInteger(x) &&
          Number.isInteger(y) &&
          x >= 2 &&
          x < cols - 2 &&
          y >= 2 &&
          y < rows - 2,
      )
    );
  }

  /** Protect a wide, connected backbone between usable entrances in each
   * component. Keep actual exterior edge cells under their original owner. */
  private reserveRoutes(
    solid: (x: number, y: number) => boolean,
    entrances: readonly { x: number; y: number }[],
    reserved?: Set<string>,
  ): boolean {
    const { cols, rows } = this.grid;
    const visited = new Uint8Array(cols * rows);
    const parent = new Int32Array(cols * rows).fill(-1);
    const goals = new Set<number>();
    const clearance = new Uint8Array(cols * rows);
    const wide = (x: number, y: number) => {
      if (x < 2 || y < 2 || x >= cols - 2 || y >= rows - 2) return false;
      const index = y * cols + x;
      if (clearance[index]) return clearance[index] === 2;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (solid(x + dx, y + dy)) {
            clearance[index] = 1;
            return false;
          }
        }
      }
      clearance[index] = 2;
      return true;
    };
    for (const { x, y } of entrances) {
      if (!wide(x, y)) return false;
      goals.add(y * cols + x);
    }
    for (let start = 0; start < cols * rows; start += 1) {
      if (visited[start] || solid(start % cols, Math.floor(start / cols))) continue;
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
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || visited[next] || solid(nx, ny))
            continue;
          visited[next] = 1;
          component.push(next);
        }
      }
      const targets = component.filter((index) => goals.has(index));
      if (!targets.length || component.length < 25) return false;
      const root = targets[0]!;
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
          if (!wide(nx, ny) || parent[next] !== -1) continue;
          parent[next] = index;
          route.push(next);
        }
      }
      const interior = route.filter((index) => {
        const x = index % cols;
        const y = Math.floor(index / cols);
        return x >= RUNUP && x < cols - RUNUP && y >= RUNUP && y < rows - RUNUP;
      });
      if (!interior.length) return false;
      const distance = (n: number) =>
        Math.abs((n % cols) - cols / 2) + Math.abs(Math.floor(n / cols) - rows / 2);
      targets.push(interior.reduce((a, b) => (distance(a) <= distance(b) ? a : b)));
      for (const target of targets) {
        if (parent[target] === -1) return false;
        if (!reserved) continue;
        let index = target;
        while (true) {
          const x = index % cols;
          const y = Math.floor(index / cols);
          for (let dy = -1; dy <= 1; dy += 1) {
            for (let dx = -1; dx <= 1; dx += 1) {
              reserved.add(vectorKey({ x: x + dx, y: y + dy }));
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

/** Select one orthogonally connected component without claiming incompatible transitions. */
function largestCompatibleComponent(
  ids: readonly string[],
  biomeMap: Pick<BiomeMap, 'getBiomeForRoomId'>,
  ax: number,
  ay: number,
  z: number,
): string[] {
  const remaining = new Set(ids);
  let best: string[] = [];
  for (const id of ids) {
    if (!remaining.delete(id)) continue;
    const component = [id];
    for (let i = 0; i < component.length; i += 1) {
      const current = component[i]!;
      const c = parseCoordinateRoomId(current)!;
      const biome = biomeMap.getBiomeForRoomId(current);
      for (const [dx, dy] of NEIGHBORS) {
        const next = formatRoomId({ x: c.x + dx, y: c.y + dy, z });
        if (!remaining.has(next)) continue;
        const compatibility = areBiomesCompatible(biome, biomeMap.getBiomeForRoomId(next));
        if (!compatibility.compatible || compatibility.requiresTransition) continue;
        remaining.delete(next);
        component.push(next);
      }
    }
    if (
      component.length > best.length ||
      (component.length === best.length && component.includes(formatRoomId({ x: ax, y: ay, z })))
    )
      best = component;
  }
  return best;
}

// Compose a bounded mass with open-space primitives. All sampling takes place
// on the same coarse grid as legacy formations.
function composedLandscape(
  kind: TerrainFormationKind,
  a: number,
  b: number,
  center: number,
  thickness: number,
  taper: number,
  wobble: number,
): boolean {
  const distance = Math.abs(b - center);
  const along = Math.abs(a - 0.5);
  const inMass = a > 0.05 && a < 0.95 && distance < 0.38;
  const valley = distance < 0.13 + wobble;
  const saddle = Math.abs(a - 0.5) < 0.13;
  const chamber = along < 0.21 && distance < 0.23;
  switch (kind) {
    case 'valley':
      return inMass && !valley && distance < 0.13 + thickness * taper;
    case 'ravine':
      return inMass && distance > 0.085 + wobble && distance < 0.32;
    case 'meadow':
      return inMass && !chamber && !valley;
    case 'saddle':
      return inMass && !saddle && distance < 0.3 * taper;
    case 'basin-network': {
      const chamberA = Math.abs(a - 0.3) < 0.14 && distance < 0.22;
      const chamberB = Math.abs(a - 0.7) < 0.14 && distance < 0.22;
      return inMass && !chamberA && !chamberB && !valley;
    }
    case 'caldera':
      return inMass && along < 0.37 && !chamber && !(saddle && b >= center);
    default:
      return false;
  }
}

// Geography-first plans are independent of civilization. All consumers share
// this exact resolver and transition projection, with no recursive road lookup.
export function createLandscapeResolver(
  grid: GridConfig,
  biomeMap: BiomeMap,
  identity: WorldGenerationIdentity,
  origin = '0,0,0',
): TerrainFormationResolver {
  const transitions = new TransitionContractResolver(identity, biomeMap, grid);
  return new TerrainFormationResolver(
    grid,
    biomeMap,
    identity,
    (id) => id !== origin,
    (id) =>
      transitions.resolveForRoom(id).map((contract) => transitions.toEdgeAccessPlan(contract)),
    biomeMap instanceof SeededBiomeMap
      ? JSON.stringify(['landscape', identity, grid.cols, grid.rows, origin])
      : undefined,
  );
}

export function formationTransition(
  contract: TransitionContract,
  plan: TerrainFormationRoomPlan | undefined,
): TransitionContract {
  if (!plan?.internalSides.has(contract.side)) return contract;
  const opening = plan.internalAccess
    .filter((edge) => edge.side === contract.side)
    .sort((a, b) => b.openingWidth - a.openingWidth || a.openingCenter - b.openingCenter)[0];
  return {
    ...contract,
    kind: opening ? 'open' : 'blocked',
    passable: Boolean(opening),
    openingWidth: opening?.openingWidth ?? 0,
    openingCenter: opening?.openingCenter ?? contract.openingCenter,
  };
}

/** Normalize the ten-tile strips on both sides together. Intersections are
 * resolved as a single block first, so opening one axis cannot close another.
 * Preserve narrow cuts unless the sampled geometry is predominantly solid. */
function normalizeLandscapeSeams(
  mask: Uint8Array,
  w: number,
  h: number,
  cols: number,
  rows: number,
): void {
  const normalize = (left: number, top: number, width: number, height: number) => {
    let count = 0;
    for (let y = top; y < top + height; y += 1) {
      for (let x = left; x < left + width; x += 1) count += mask[y * w + x]!;
    }
    const value = count * 2 >= width * height ? 1 : 0;
    for (let y = top; y < top + height; y += 1) {
      for (let x = left; x < left + width; x += 1) mask[y * w + x] = value;
    }
  };
  const nearSeam = (n: number, span: number) =>
    (n >= span - RUNUP && n % span >= span - RUNUP) || (n >= span && n % span < RUNUP);
  for (let y = rows; y < h; y += rows) {
    for (let x = cols; x < w; x += cols) normalize(x - RUNUP, y - RUNUP, RUNUP * 2, RUNUP * 2);
  }
  for (let x = cols; x < w; x += cols) {
    for (let y = RUNUP; y < h - RUNUP; y += 1) {
      if (!nearSeam(y, rows)) normalize(x - RUNUP, y, RUNUP * 2, 1);
    }
  }
  for (let y = rows; y < h; y += rows) {
    for (let x = RUNUP; x < w - RUNUP; x += 1) {
      if (!nearSeam(x, cols)) normalize(x, y - RUNUP, 1, RUNUP * 2);
    }
  }
}

/** Nearby subordinate formations share the primary landscape identity. */
function relatedFamilies(kind: TerrainFormationKind): readonly TerrainFormationKind[] {
  switch (kind) {
    case 'mountain':
    case 'ridge':
    case 'spurs':
      return ['outcrops', 'spurs', 'saddle', 'meadow'];
    case 'canyon':
    case 'ravine':
    case 'escarpment':
      return ['mesa', 'outcrops', 'peninsula'];
    case 'basin':
    case 'caldera':
    case 'basin-network':
      return ['meadow', 'outcrops', 'basin'];
    default:
      return ['outcrops', 'peninsula', 'mesa'];
  }
}
