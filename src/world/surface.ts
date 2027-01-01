import type { RoomSnapshot } from './types.js';
import type { ResolvedAtmosphereView } from './atmosphereTypes.js';
import { isSolidTile, tileHasTag } from './tiles.js';
import { isChasmTile } from './chasms.js';

// Surface identity is derived, never written into generated rooms or their revisions.
export const materials = {
  sand: { drain: 3 },
  soil: { drain: 2 },
  stone: { drain: 1 },
  wood: { drain: 2 },
  wall: { drain: 0 },
  water: { drain: 0 },
  void: { drain: 0 },
};
export function materialAt(room: RoomSnapshot, x: number, y: number): keyof typeof materials {
  const tile = room.layout[y]?.[x];
  if (!tile || (room.chasm && isChasmTile(room, x, y))) return 'void';
  if (tileHasTag(tile, 'liquid')) return 'water';
  if (isSolidTile(tile)) return 'wall';
  if (room.layer?.kind === 'townInterior') return 'wood';
  if (tile !== '.' || room.layer || room.cave || room.town) return 'stone';
  if (room.biomeId === 'amber-dunes' || room.biomeId === 'glass-desert') return 'sand';
  return room.biomeId === 'mosaic-coast' ? 'stone' : 'soil';
}

// One byte per tile: low nibble = water depth, high nibble = fading contact mark.
// Use sparse triples, paired depths or raw bytes. No per-tile JSON.
function pack(cells: Uint8Array) {
  let count = 0,
    marks = 0;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i]) count++;
    marks |= cells[i];
  }
  if (!count) return '';
  let data = '';
  if (count * 3 < (marks < 16 ? cells.length / 2 : cells.length)) {
    for (let i = 0; i < cells.length; i++)
      if (cells[i]) data += String.fromCharCode(i >> 8, i & 255, cells[i]);
    return 's' + btoa(data);
  }
  if (marks < 16) {
    for (let i = 0; i < cells.length; i += 2)
      data += String.fromCharCode(cells[i] | (cells[i + 1] << 4));
    return 'n' + btoa(data);
  }
  return 'd' + btoa(String.fromCharCode(...cells));
}
export function unpackSurface(code: string, cells: Uint8Array): boolean {
  if (!code || code.length > 1 + 4 * Math.ceil(cells.length / 3)) return false;
  let data: string;
  try {
    data = atob(code.slice(1));
  } catch {
    return false;
  }
  if (code[0] === 'n' && data.length === Math.ceil(cells.length / 2)) {
    for (let i = 0; i < cells.length; i++)
      cells[i] = (data.charCodeAt(i >> 1) >> ((i & 1) * 4)) & 15;
    return true;
  }
  cells.fill(0);
  if (code[0] === 'd' && data.length === cells.length) {
    for (let i = 0; i < data.length; i++) cells[i] = data.charCodeAt(i);
    return true;
  }
  if (code[0] !== 's' || data.length % 3 !== 0) return false;
  for (let i = 0; i < data.length; i += 3) {
    const index = data.charCodeAt(i) * 256 + data.charCodeAt(i + 1);
    if (index >= cells.length) return false;
    cells[index] = data.charCodeAt(i + 2);
  }
  return true;
}

function hash(value: number) {
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return (value ^ (value >>> 16)) >>> 0;
}
function roomSeed(id: string) {
  let seed = 1;
  for (let i = 0; i < id.length; i++) seed = Math.imul(seed, 31) + id.charCodeAt(i);
  return seed >>> 0;
}

class Field {
  readonly cells: Uint8Array;
  readonly drain: Uint8Array;
  readonly height: Uint8Array;
  readonly rows: string[] = [];
  cached?: string;
  readonly seed: number;
  constructor(
    id: string,
    readonly width: number,
    size: number,
  ) {
    this.seed = roomSeed(id);
    this.cells = new Uint8Array(size);
    this.drain = new Uint8Array(size);
    this.height = new Uint8Array(size);
    // Shallow, overlapping basins give neighboring tiles a common low point.
    // Only derived once; the wise old snake never saves the shape of a puddle.
    this.height.fill(7);
    const rows = size / width;
    for (let k = 0; k < Math.ceil(size / 64); k++) {
      const center = hash(this.seed + k * 7577);
      const cx = center % width,
        cy = (center >>> 16) % rows;
      for (let y = Math.max(0, cy - 3); y <= Math.min(rows - 1, cy + 3); y++)
        for (let x = Math.max(0, cx - 4); x <= Math.min(width - 1, cx + 4); x++) {
          const i = y * width + x;
          const basin = (x - cx) ** 2 * 0.5 + (y - cy) ** 2 + (hash(center + i) % 3) * 0.5;
          this.height[i] = Math.min(this.height[i], Math.round(basin));
        }
    }
  }
  sync(room: RoomSnapshot) {
    for (let y = 0; y < room.layout.length; y++) {
      const row = room.layout[y];
      if (this.rows[y] === row) continue;
      this.rows[y] = row;
      for (let x = 0; x < this.width; x++) {
        const i = y * this.width + x;
        this.drain[i] = materials[materialAt(room, x, y)].drain;
        if (!this.drain[i] && this.cells[i]) {
          this.cells[i] = 0;
          this.cached = undefined;
        }
      }
    }
  }
  encode() {
    return (this.cached ??= pack(this.cells));
  }
  // One bounded transfer per drop. Excess runs toward a lower adjacent surface
  // without allocating a second grid or allowing flow through barriers.
  rain(tick: number, weather: number, count: number) {
    let seed = hash(this.seed ^ weather ^ Math.imul(tick, 7919));
    const cells = this.cells,
      w = this.width;
    for (let j = 0; j < count; j++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      let i = Math.floor((seed / 4294967296) * cells.length);
      if (!this.drain[i]) continue;
      if ((cells[i] & 15) >= 4) {
        const dir = (seed >>> 12) & 3;
        const next = i + (dir === 0 ? -w : dir === 1 ? w : dir === 2 ? -1 : 1);
        if (
          this.drain[next] &&
          (dir < 2 || Math.floor(i / w) === Math.floor(next / w)) &&
          this.height[next] + (cells[next] & 15) < this.height[i] + (cells[i] & 15)
        )
          i = next;
      }
      if ((cells[i] & 15) < 15 - this.height[i]) {
        cells[i]++;
        this.cached = undefined;
      }
    }
  }
  dry(seconds: number, raining: boolean) {
    const cells = this.cells;
    let alive = 0;
    for (let i = 0; i < cells.length; i++) {
      const old = cells[i];
      if (!old) continue;
      const depth = Math.max(
        0,
        (old & 15) -
          seconds * (raining ? Math.max(0, this.drain[i] - 1) : Math.max(1, this.drain[i])),
      );
      const mark = Math.max(0, (old >> 4) - seconds * (raining ? 3 : 1));
      const value = depth | (mark << 4);
      if (value !== old) {
        cells[i] = value;
        this.cached = undefined;
      }
      alive |= value;
    }
    return alive !== 0;
  }
}

export type SurfaceSave = [string, string][];
type Climate = Pick<ResolvedAtmosphereView, 'localVisual' | 'sheltered' | 'state'>;
function rainfall(view: Climate) {
  if (view.sheltered) return 0;
  switch (view.localVisual) {
    case 'rain':
    case 'neonRain':
      return 0.24;
    case 'heavyRain':
    case 'monsoon':
    case 'thunder':
      return 0.65;
    default:
      return 0;
  }
}

export class SurfaceWater {
  private readonly fields = new Map<string, Field>();
  private readonly carry = new Map<string, number>();
  private elapsed = 0;
  private tick = 0;
  constructor(private readonly grid: { cols: number; rows: number }) {}
  private field(id: string) {
    let field = this.fields.get(id);
    if (field) this.fields.delete(id);
    else field = new Field(id, this.grid.cols, this.grid.cols * this.grid.rows);
    this.fields.set(id, field);
    // Bounded even for rapid travel; never pin a RoomSnapshot or generate neighbors.
    if (this.fields.size > 16) {
      const first = this.fields.keys().next().value;
      if (first !== undefined) this.fields.delete(first);
    }
    return field;
  }
  contact(room: RoomSnapshot, x: number, y: number, player: string) {
    const material = materialAt(room, x, y);
    if (material === 'water') {
      this.carry.set(player, 15);
      return;
    }
    if (!materials[material].drain) return;
    const i = y * this.grid.cols + x;
    const cell = this.fields.get(room.id)?.cells[i] ?? 0;
    const depth = cell & 15;
    const carried = this.carry.get(player) ?? 0;
    if (material !== 'sand' && !carried && depth < 10) return;
    const field = this.field(room.id);
    field.sync(room);
    const mark = Math.max(cell >> 4, material === 'sand' ? 15 : carried);
    // A puddle lends at most four units. Never multiply water by circling a pool.
    const pickup = depth >= 10 && carried < 4 ? 4 - carried : 0;
    const value = (mark << 4) | Math.min(15, depth + (pickup ? -pickup : carried ? 1 : 0));
    if (value !== cell) {
      field.cells[i] = value;
      field.cached = undefined;
    }
    if (pickup) this.carry.set(player, 4);
    else if (carried > 1) this.carry.set(player, carried - 1);
    else this.carry.delete(player);
  }
  advance(ms: number, visit: (emit: (room: RoomSnapshot, view: Climate) => void) => void) {
    if (!(ms > 0 && Number.isFinite(ms))) return;
    this.elapsed += ms;
    const steps = Math.floor(this.elapsed / 250);
    if (!steps) return;
    this.elapsed -= steps * 250;
    const seconds = Math.floor(((this.tick % 4) + steps) / 4);
    this.tick += steps;
    if (seconds)
      for (const [player, value] of this.carry) {
        if (value <= seconds) this.carry.delete(player);
        else this.carry.set(player, value - seconds);
      }
    const active = new Set<string>();
    visit((room, view) => {
      if (active.has(room.id)) return;
      active.add(room.id);
      const rate = rainfall(view);
      if (!rate && !this.fields.has(room.id)) return;
      const field = this.field(room.id);
      field.sync(room);
      if (seconds && !field.dry(seconds, rate > 0) && !rate) {
        this.fields.delete(room.id);
        return;
      }
      if (rate) {
        const count = Math.ceil(
          field.cells.length * rate * Math.max(0.35, view.state.weatherIntensity),
        );
        // Bound time skips. Replaying hours of individual impacts has no visual benefit.
        for (let k = Math.min(steps, 16) - 1; k >= 0; k--)
          field.rain(this.tick - k, view.state.weatherSeed, count);
      }
    });
    if (seconds)
      for (const [id, field] of this.fields)
        if (!active.has(id) && !field.dry(seconds, false)) this.fields.delete(id);
  }
  projection(ids: readonly string[]) {
    const result: Record<string, string> = {};
    if (this.fields.size)
      for (const id of ids) {
        const value = this.fields.get(id)?.encode();
        if (value) result[id] = value;
      }
    return result;
  }
  save(): SurfaceSave | undefined {
    const result: SurfaceSave = [];
    let bytes = 0;
    for (const [id, field] of [...this.fields].reverse()) {
      const value = field.encode();
      if (!value) continue;
      const entry: [string, string] = [id, value];
      const size = new TextEncoder().encode(JSON.stringify(entry)).length + 1;
      if (bytes + size + 1 > 3072) continue;
      result.push(entry);
      bytes += size;
      if (result.length === 3) break;
    }
    return result.length ? result.reverse() : undefined;
  }
  restore(saved?: SurfaceSave) {
    this.fields.clear();
    this.carry.clear();
    this.elapsed = this.tick = 0;
    if (!Array.isArray(saved)) return;
    for (const entry of saved.slice(-3)) {
      if (!Array.isArray(entry)) continue;
      const [id, code] = entry;
      if (typeof id !== 'string' || typeof code !== 'string' || id.length > 256) continue;
      const field = this.field(id);
      if (!unpackSurface(code, field.cells)) this.fields.delete(id);
    }
  }
}
