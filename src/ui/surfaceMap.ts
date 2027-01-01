import type { RoomSnapshot } from '../world/types.js';
import { materialAt, unpackSurface } from '../world/surface.js';

// Same filtered, low-resolution overlay strategy as RoomLighting. Never read
// the light texture: wet floors still work with dynamic lighting disabled.
export const surfaceSamples = 3;
export class SurfaceMap {
  private readonly cells: Uint8Array;
  private readonly previous: Uint8Array;
  private readonly sand: Uint8Array;
  private code = '';
  readonly width: number;
  readonly height: number;
  constructor(room: RoomSnapshot) {
    const cols = room.layout[0].length;
    this.width = cols * surfaceSamples;
    this.height = room.layout.length * surfaceSamples;
    this.cells = new Uint8Array(cols * room.layout.length);
    this.previous = new Uint8Array(this.cells.length);
    this.sand = new Uint8Array(this.cells.length);
    for (let i = 0; i < this.cells.length; i++)
      this.sand[i] = Number(materialAt(room, i % cols, Math.floor(i / cols)) === 'sand');
  }
  update(code: string, rgba: Uint8ClampedArray) {
    if (this.code === code) return false;
    this.code = code;
    if (!unpackSurface(code, this.cells)) this.cells.fill(0);
    const cols = this.width / surfaceSamples;
    let changed = false;
    for (let i = 0; i < this.cells.length; i++) {
      const cell = this.cells[i];
      // A new contact also changes the connecting arms of adjacent marks.
      if (
        cell === this.previous[i] &&
        (!(cell >> 4) ||
          (this.cells[i - 1] === this.previous[i - 1] &&
            this.cells[i + 1] === this.previous[i + 1] &&
            this.cells[i - cols] === this.previous[i - cols] &&
            this.cells[i + cols] === this.previous[i + cols]))
      )
        continue;
      changed = true;
      const x = i % cols,
        y = Math.floor(i / cols),
        depth = cell & 15,
        mark = cell >> 4;
      const base = (y * this.width + x) * surfaceSamples;
      for (let k = 0; k < 9; k++) {
        const u = k % 3,
          v = Math.floor(k / 3),
          p = (base + v * this.width + u) * 4;
        if (!cell) {
          rgba.fill(0, p, p + 4);
          continue;
        }
        const noise = (Math.imul((i + 17) ^ Math.imul(k + 1, 7919), 0x9e3779b1) >>> 26) % 12;
        const wet = Math.max(0, Math.min(1, (depth - noise * 0.32) / 5));
        const pool = depth >= 11 && depth - noise / 4 >= 10;
        const sheen = pool && noise === 1 && v === 1;
        const trail =
          mark > 0 &&
          (k === 4 ||
            (k === 1 && this.cells[i - cols] >= 16) ||
            (k === 7 && this.cells[i + cols] >= 16) ||
            (k === 3 && x > 0 && this.cells[i - 1] >= 16) ||
            (k === 5 && x + 1 < cols && this.cells[i + 1] >= 16));
        const sand = trail && this.sand[i] && !depth;
        rgba[p] = sheen ? 163 : sand ? 89 : pool ? 42 : 13;
        rgba[p + 1] = sheen ? 205 : sand ? 54 : pool ? 87 : 28;
        rgba[p + 2] = sheen ? 219 : sand ? 21 : pool ? 114 : 43;
        rgba[p + 3] = Math.min(135, wet * (pool ? 100 : 52) + (trail ? mark * (sand ? 3 : 5) : 0));
      }
    }
    this.previous.set(this.cells);
    return changed;
  }
}
