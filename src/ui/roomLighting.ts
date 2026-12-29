import { getBiomeDefinition } from '../world/biomes.js';
import { roomFixtures, fixturePower, type Fixture } from './worldLights.js';
import { isChasmTile } from '../world/chasms.js';
import type {
  LightSource,
  ResolvedAtmosphereView,
  AtmosphereState,
} from '../world/atmosphereTypes.js';
import type { RoomSnapshot } from '../world/types.js';
import { isSolidTile } from '../world/tiles.js';
import { isTownBuildingExterior } from '../world/town.js';
import { clamp01 } from '../core/math.js';

// A filtered texel spans a third of a tile, independent of display scale.
export const SAMPLES = 3;
const clamp = clamp01;

export function sunlight(
  state: Pick<AtmosphereState, 'dayPhase' | 'phaseProgress' | 'globalWeather' | 'skyEvent'> &
    Partial<Pick<AtmosphereState, 'weatherIntensity' | 'weatherTransitionProgress'>>,
  air = 0,
) {
  const phase = { dawn: 0, day: 1, dusk: 2, night: 3 }[state.dayPhase];
  // Follow the game's phases. At dawn the sun is in the east (+x); north is up.
  const t = Math.round(clamp((phase + state.phaseProgress) / 3) * 240) / 240;
  const angle = t * Math.PI;
  const altitude = Math.sin(angle) * 1.27;
  const length = Math.min(6, 1 / Math.tan(Math.max(0.01, altitude)));
  const strength =
    Math.round((state.weatherIntensity ?? 1) * (state.weatherTransitionProgress ?? 1) * 32) / 32;
  const cover = {
    clear: 0,
    wind: 0.08,
    heatwave: 0,
    rain: 0.59,
    storm: 0.87,
    coldfront: 0.46,
    fog: 0.78,
  }[state.globalWeather];
  const cloud = (1 - cover * strength) * (1 - 0.7 * air);
  return {
    dx: -Math.cos(angle) * length,
    dy: -Math.sin(angle) * length,
    opacity:
      phase === 3 || state.skyEvent?.current === 'eclipse' ? 0 : clamp(altitude * 4) * 0.32 * cloud,
  };
}

// Height relative to one tile. Cap low-angle projections to keep moving
// silhouettes attached to their owners even at sunrise and sunset.
const profiles = {
  apple: { height: 0.09, limit: 0.12, opacity: 0.18 },
  snake: { height: 0.13, limit: 0.15, opacity: 0.22 },
  actor: { height: 0.36, limit: 0.45, opacity: 0.24 },
  car: { height: 0.55, limit: 0.68, opacity: 0.26 },
};

// Rooms in underground biomes can still be surface-format town rooms.
function skyVisible(
  room: Pick<RoomSnapshot, 'layer' | 'cave'> & Partial<Pick<RoomSnapshot, 'biomeId'>>,
  view: ResolvedAtmosphereView,
) {
  return (
    !room.layer &&
    !room.cave &&
    view.shelterMode === 'exposed' &&
    !getBiomeDefinition(room.biomeId ?? view.biomeId)?.tags.includes('underground')
  );
}

function airDensity(view: ResolvedAtmosphereView) {
  const base =
    view.localVisual === 'whiteout'
      ? 1
      : view.localVisual === 'fog'
        ? 0.85
        : view.localVisual === 'steam'
          ? 0.48
          : view.localVisual === 'mist'
            ? 0.38
            : 0;
  return (
    Math.round(
      base *
        (0.45 + 0.55 * (view.state.weatherIntensity ?? 1)) *
        (view.state.weatherTransitionProgress ?? 1) *
        32,
    ) / 32
  );
}

export function objectShadows(
  room: Pick<RoomSnapshot, 'layer' | 'cave'> & Partial<Pick<RoomSnapshot, 'biomeId'>>,
  view: ResolvedAtmosphereView,
) {
  const sun = sunlight(view.state, airDensity(view));
  const direct = skyVisible(room, view) && sun.opacity > 0;
  const length = Math.hypot(sun.dx, sun.dy);
  function project(profile: typeof profiles.snake) {
    if (!direct) return { dx: 0, dy: 0.045, alpha: 0.1 };
    const scale = Math.min(profile.height, profile.limit / length);
    return {
      dx: sun.dx * scale,
      dy: sun.dy * scale,
      alpha: profile.opacity - (profile.opacity - 0.08) * (1 - sun.opacity / 0.32),
    };
  }
  return {
    snake: project(profiles.snake),
    apple: project(profiles.apple),
    actor: project(profiles.actor),
    car: project(profiles.car),
  };
}

const TOWER_HEIGHT = 5;

interface Beam {
  x: number;
  y: number;
  radius: number;
  dx?: number;
  dy?: number;
  indices: number[];
  power: number[];
  color: number;
  strength: number;
  frame: number;
}
export interface LightNeighbor {
  field: RoomLighting;
  x: number;
  y: number;
}
/** Room-local, presentation only. No world generation, RNG or actor state writes. */
export class RoomLighting {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8ClampedArray;
  private readonly tallest: number;
  private readonly heights: Float32Array;
  private readonly shade: Float32Array;
  private readonly energy: Float64Array;
  readonly fixtures: Fixture[];
  private readonly vectors: Float32Array;
  private haze?: Float32Array;
  private hazeTick = -1;
  private readonly occlusion: Float32Array;
  private readonly reflection: Float32Array;
  private readonly dirty: Uint8Array;
  private readonly changed: number[] = [];
  private frame = 0;
  private neighbors: readonly LightNeighbor[] = [];
  private neighborKey = '';
  private static sequence = 0;
  private readonly serial = RoomLighting.sequence++;
  private readonly beams = new Map<string, Beam>();
  private sunKey = '';
  private frameKey = '';
  constructor(readonly room: RoomSnapshot) {
    const cols = room.layout[0].length;
    this.width = cols * SAMPLES;
    this.height = room.layout.length * SAMPLES;
    const size = this.width * this.height;
    this.heights = new Float32Array(cols * room.layout.length);
    this.shade = new Float32Array(size);
    this.energy = new Float64Array(size * 4);
    this.rgba = new Uint8ClampedArray(size * 4);
    this.vectors = new Float32Array(size * 2);
    this.occlusion = new Float32Array(size);
    this.reflection = new Float32Array(size);
    this.dirty = new Uint8Array(size);
    this.fixtures = roomFixtures(room);
    for (let y = 0; y < room.layout.length; y++)
      for (let x = 0; x < cols; x++) {
        const tile = room.layout[y][x];
        this.heights[y * cols + x] = isTownBuildingExterior(room, x, y)
          ? 3.5
          : isSolidTile(tile)
            ? 1.25
            : 0;
      }
    // Only surviving perimeter walls are tall. The open floor and door
    // must still transmit light inside the walkable tower.
    for (const site of room.ruins ?? []) {
      if (room.layer || site.kind !== 'wizardTower' || site.condition === 'cleared') continue;
      for (const { x, y } of site.cells) {
        if (room.layout[y]?.[x] === '#') this.heights[y * cols + x] = TOWER_HEIGHT;
      }
    }
    for (const tree of room.vegetation ?? [])
      if (tree.ambientTree)
        this.heights[tree.y * cols + tree.x] = 2.5 + (tree.canopySize ?? 3) * 0.28;
    this.tallest = this.heights.reduce((a, b) => Math.max(a, b), 0);
    // Sub-tile contact shade is confined to the edge touching an obstruction.
    for (let y = 0; y < room.layout.length; y++)
      for (let x = 0; x < cols; x++) {
        if (this.heightAt(x, y)) continue;
        const water = ['~', 'O'].includes(room.layout[y][x]) && !isChasmTile(room, x, y);
        for (let j = 0; j < SAMPLES; j++)
          for (let i = 0; i < SAMPLES; i++) {
            const k = (y * SAMPLES + j) * this.width + x * SAMPLES + i;
            const side = i !== 1 && this.heightAt(x + i - 1, y);
            const end = j !== 1 && this.heightAt(x, y + j - 1);
            // Leave the solar projection as the only strong wall edge.
            if (side || end) this.occlusion[k] = side && end ? 0.043 : 0.017;
            if (water) this.reflection[k] = 0.12 + (0.11 * ((x * 13 + y * 7 + j * 5 + i) % 7)) / 6;
          }
      }
  }
  private heightAt(x: number, y: number) {
    const cols = this.width / SAMPLES;
    return x < 0 || y < 0 || x >= cols || y >= this.height / SAMPLES
      ? this.outsideHeight(x, y)
      : this.heights[Math.floor(y) * cols + Math.floor(x)];
  }
  private projectSun(sun: ReturnType<typeof sunlight>) {
    const key = [sun.dx, sun.dy, sun.opacity].join('/');
    if (key === this.sunKey) return;
    this.sunKey = key;
    this.shade.fill(0);
    if (!sun.opacity || !this.tallest) return;
    const cols = this.width / SAMPLES;
    const distance = Math.hypot(sun.dx, sun.dy);
    const dx = (sun.dx / distance) * 0.45,
      dy = (sun.dy / distance) * 0.45;
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++) {
        const px = (x + 0.5) / SAMPLES,
          py = (y + 0.5) / SAMPLES;
        const z = this.heights[Math.floor(py) * cols + Math.floor(px)];
        // Nothing beyond the tallest possible projection can reach this sample.
        const limit = distance * (this.tallest - z);
        for (let i = 1; i * 0.45 < limit; i++) {
          const u = px - i * dx,
            v = py - i * dy;
          if (u < 0 || v < 0 || u >= this.width / SAMPLES || v >= this.height / SAMPLES) break;
          const excess =
            (this.heights[Math.floor(v) * cols + Math.floor(u)] - z) * distance - i * 0.45;
          if (excess > 0) {
            this.shade[y * this.width + x] =
              sun.opacity * (0.55 + 0.45 * clamp(excess)) * (1 - 0.012 * i);
            break;
          }
        }
      }
  }
  // Low-frequency overlapping wisps in the existing filtered lightmap.
  // Reuse the field between ticks, including when a moving lamp crosses it.
  private updateHaze(tick: number) {
    if (this.hazeTick === tick) return;
    this.hazeTick = tick;
    const haze = (this.haze ??= new Float32Array(this.shade.length));
    const t = tick * 0.045;
    for (let y = 0; y < this.height; y++) {
      const row = (y / this.height) * Math.PI * 2;
      const shift = Math.sin(row + t * 0.6),
        swell = Math.cos(2 * row - t * 0.5);
      for (let x = 0; x < this.width; x++) {
        const col = (x / this.width) * Math.PI * 2;
        haze[y * this.width + x] =
          0.5 +
          0.22 * Math.sin(col + t + shift) +
          0.16 * Math.cos(row * 2 + col - t * 0.7) +
          0.12 * swell * Math.sin(3 * col + shift + t);
      }
    }
  }
  private outsideHeight(x: number, y: number) {
    for (const n of this.neighbors) {
      const u = Math.floor(x - n.x),
        v = Math.floor(y - n.y),
        cols = n.field.width / SAMPLES;
      if (u >= 0 && v >= 0 && u < cols && v < n.field.height / SAMPLES)
        return n.field.heights[v * cols + u];
    }
    return 0;
  }
  // Traverse tile boundaries once. The first struck surface receives light.
  private blocked(x: number, y: number, dx: number, dy: number, tx: number, ty: number) {
    let u = Math.floor(x),
      v = Math.floor(y);
    const sx = dx > 0 ? 1 : -1,
      sy = dy > 0 ? 1 : -1;
    const ax = Math.abs(dx),
      ay = Math.abs(dy);
    let nextX = (dx > 0 ? u + 1 - x : x - u) * ay,
      nextY = (dy > 0 ? v + 1 - y : y - v) * ax;
    while (u !== tx || v !== ty) {
      if (v === ty || (u !== tx && nextX < nextY)) {
        u += sx;
        nextX += ay;
      } else if (u === tx || nextY < nextX) {
        v += sy;
        nextY += ax;
      } else {
        u += sx;
        v += sy;
        nextX += ay;
        nextY += ax;
      }
      if ((u !== tx || v !== ty) && this.heightAt(u, v)) return true;
    }
    return false;
  }
  private trace(light: LightSource, x: number, y: number, r: number, old?: Beam) {
    const indices = old?.indices ?? [],
      power = old?.power ?? [];
    indices.length = power.length = 0;
    const cx = x + 0.5,
      cy = y + 0.5,
      cone = light.cone;
    const right = Math.min(this.width, Math.ceil((cx + r) * SAMPLES));
    const bottom = Math.min(this.height, Math.ceil((cy + r) * SAMPLES));
    const left = Math.max(0, Math.floor((cx - r) * SAMPLES));
    for (let j = Math.max(0, Math.floor((cy - r) * SAMPLES)); j < bottom; j++) {
      const dy = (j + 0.5) / SAMPLES - cy;
      for (let i = left; i < right; i++) {
        const dx = (i + 0.5) / SAMPLES - cx,
          d2 = dx * dx + dy * dy,
          f = d2 / (r * r);
        if (f >= 1) continue;
        const aim =
          cone && d2 > 0.24 ? clamp(((dx * cone.x + dy * cone.y) / Math.sqrt(d2) - 0.72) * 5) : 1;
        if (!aim || this.blocked(cx, cy, dx, dy, Math.floor(i / SAMPLES), Math.floor(j / SAMPLES)))
          continue;
        indices.push(j * this.width + i);
        // A small same-side fill at the foot of a lit surface. It can
        // never reveal a sample that failed the visibility test.
        const fill = this.occlusion[j * this.width + i] * 1.35;
        power.push((aim * (1 - f) * (1 - f) * (1 + fill)) / (1 + 2 * f));
      }
    }
    return {
      x,
      y,
      radius: r,
      dx: cone?.x,
      dy: cone?.y,
      indices,
      power,
      color: light.color,
      strength: 0,
      frame: this.frame,
    };
  }
  // Retain the sum. Only subtract/add footprints whose position, shape,
  // color or output changed. Stationary neighbors never need re-blending.
  private paint(beam: Beam, strength: number) {
    const red = (beam.color >> 16) & 255,
      green = (beam.color >> 8) & 255,
      blue = beam.color & 255;
    for (let j = 0; j < beam.indices.length; j++) {
      const k = beam.indices[j],
        i = k * 4,
        value = beam.power[j] * strength;
      this.energy[i] += red * value;
      this.energy[i + 1] += green * value;
      this.energy[i + 2] += blue * value;
      this.energy[i + 3] += value;
      this.vectors[k * 2] += value * (((k % this.width) + 0.5) / SAMPLES - beam.x - 0.5);
      this.vectors[k * 2 + 1] +=
        value * ((Math.floor(k / this.width) + 0.5) / SAMPLES - beam.y - 0.5);
      if (!this.dirty[k]) {
        this.dirty[k] = 1;
        this.changed.push(k);
      }
    }
  }
  private emit(
    light: LightSource,
    x: number,
    y: number,
    id: string,
    strength: number,
    ms: number,
    reach: number,
  ) {
    const r = light.radiusTiles * reach;
    if (
      !(
        r > 0 &&
        strength > 0 &&
        x + r >= -0.5 &&
        y + r >= -0.5 &&
        x - r < this.width / SAMPLES &&
        y - r < this.height / SAMPLES
      )
    )
      return;
    const tick = Math.floor(ms / 100);
    if (light.flicker)
      strength *=
        1 +
        0.035 * Math.sin(tick * 0.53 + light.x * 1.7 + light.y) +
        0.012 * Math.sin(tick * 1.31 + light.y);
    if (light.pulse)
      strength *= 0.68 + (light.color === 0x438aff ? 1 : -1) * 0.32 * Math.sin(tick * 0.8);
    let b = this.beams.get(id);
    if (
      !b ||
      b.x !== x ||
      b.y !== y ||
      b.radius !== r ||
      b.dx !== light.cone?.x ||
      b.dy !== light.cone?.y
    ) {
      if (b) this.paint(b, -b.strength);
      b = this.trace(light, x, y, r, b);
      this.beams.set(id, b);
    }
    if (b.color !== light.color) {
      this.paint(b, -b.strength);
      b.color = light.color;
      b.strength = 0;
    }
    if (b.strength !== strength) {
      this.paint(b, strength - b.strength);
      b.strength = strength;
    }
    b.frame = this.frame;
  }
  // One soft projection. Opposing lamps cancel instead of flipping the
  // shadow back and forth when their intensities cross.
  localShadow(x: number, y: number, scale: number) {
    const u = Math.floor(x * SAMPLES),
      v = Math.floor(y * SAMPLES);
    if (u < 0 || v < 0 || u >= this.width || v >= this.height) return;
    const i = (v * this.width + u) * 2;
    const dx = this.vectors[i],
      dy = this.vectors[i + 1];
    if (dx * dx + dy * dy < 0.000001) return;
    const weight = scale / Math.max(1, Math.sqrt(dx * dx + dy * dy));
    return { dx: dx * weight, dy: 0.045 + dy * weight, alpha: 0.12 };
  }
  update(view: ResolvedAtmosphereView, ms: number, neighbors: readonly LightNeighbor[] = []) {
    const neighborKey = neighbors.length
      ? neighbors.map((n) => [n.field.serial, n.x, n.y].join('/')).join('|')
      : '';
    if (neighborKey !== this.neighborKey) {
      this.neighborKey = neighborKey;
      this.beams.clear();
      this.energy.fill(0);
      this.vectors.fill(0);
      this.frameKey = '';
    }
    this.neighbors = neighbors;
    const sky = skyVisible(this.room, view);
    const air = airDensity(view);
    const sun = sunlight(view.state, air);
    if (!sky) sun.opacity = 0;
    const fog = air && view.particles?.density > 0 && view.particles.alpha > 0 ? air : 0;
    const tick = fog ? Math.floor(ms / 250) : 0;
    if (fog) this.updateHaze(tick);
    const dark = Math.max(
      view.darkness.darknessAlpha,
      this.room.layer?.kind === 'ruinInterior'
        ? 0.44
        : this.room.layer?.kind === 'townInterior'
          ? 0.16
          : 0,
    );
    const phase = view.state.dayPhase;
    const warm =
      sky && (phase === 'dusk' || phase === 'dawn')
        ? Math.round(Math.sin(view.state.phaseProgress * Math.PI) * 20 * (sun.opacity / 0.32))
        : 0;
    const wet =
      view.localVisual === 'rain' ||
      view.localVisual === 'neonRain' ||
      view.localVisual === 'heavyRain';
    const reach = air
      ? 1 - air * 0.31
      : dark >= 0.8 && view.state.globalWeather === 'storm' && view.shelterMode === 'exposed'
        ? 0.72
        : 1;
    const key = [
      sun.opacity && sun.dx,
      sun.opacity && sun.dy,
      sun.opacity,
      dark,
      warm,
      wet,
      fog,
      tick,
      view.localVisual,
    ].join('/');
    const full = this.frameKey !== key;
    if (full) {
      this.frameKey = key;
      this.projectSun(sun);
    }
    this.frame++;
    const place = (field: RoomLighting, x: number, y: number) => {
      const prefix = field === this ? '' : field.room.id + '/';
      for (const f of field.fixtures)
        this.emit(
          f,
          f.x + x,
          f.y + y,
          prefix + f.id,
          f.intensity * fixturePower(f, view),
          ms,
          reach,
        );
      for (const l of view.darkness.lightSources)
        if (l.roomId === field.room.id)
          this.emit(l, l.x + x, l.y + y, prefix + l.id, l.intensity, ms, reach);
    };
    place(this, 0, 0);
    for (const n of neighbors) place(n.field, n.x, n.y);
    // A retained layer must never pin a chain of evicted neighbors.
    this.neighbors = [];
    for (const [id, b] of this.beams)
      if (b.frame !== this.frame) {
        this.paint(b, -b.strength);
        this.beams.delete(id);
      }
    if (!full && !this.changed.length) return false;
    const cool = dark > 0.8 && !sky;
    const fogColor = view.particles?.color ?? 0xd8ecff;
    const size = full ? this.shade.length : this.changed.length;
    for (let j = 0; j < size; j++) {
      const k = full ? j : this.changed[j],
        i = k * 4;
      this.dirty[k] = 0;
      const e = this.energy[i + 3],
        shadow = this.shade[k];
      const contact = sun.opacity || dark ? this.occlusion[k] : 0;
      const ambient = dark + (1 - dark) * (shadow + contact * (1 - shadow));
      // Weight the sky color by actual shading. A trace of shadow used to
      // recolor the entire ambient mask, especially noticeable at 92% dark.
      const shade = shadow ? ((1 - dark) * shadow) / ambient : 0;
      const red = (cool ? 7 : 3) + shade * 15,
        green = (cool ? 13 : 8) + shade * 19,
        blue = (cool ? 31 : 21) + shade * 30;
      if (e < 1e-8 && !warm && !fog) {
        this.rgba[i] = ambient ? red : 0;
        this.rgba[i + 1] = ambient ? green : 0;
        this.rgba[i + 2] = ambient ? blue : 0;
        this.rgba[i + 3] = 255 * ambient;
        continue;
      }
      const dim = ambient * (1 - Math.min(0.97, Math.max(0, e) * 1.4));
      const glow =
        e > 1e-8
          ? Math.min(
              0.26,
              e * (0.06 + 0.17 * ambient + this.reflection[k] + (wet ? 0.035 : 0) + fog * 0.07),
            )
          : 0;
      const tint = warm * 0.002 * (1 - dim);
      const alpha = dim + (glow + tint) * (1 - dim);
      const blend = glow ? (glow * (1 - dim)) / (alpha * e) : 0;
      const base = dim / (alpha || 1),
        gold = (tint * (1 - dim)) / (alpha || 1);
      this.rgba[i] = base * red + blend * this.energy[i] + gold * 255;
      this.rgba[i + 1] = base * green + blend * this.energy[i + 1] + gold * 161;
      this.rgba[i + 2] = base * blue + blend * this.energy[i + 2] + gold * 81;
      if (fog && this.haze) {
        const veil = fog * this.haze[k] * (0.095 * (1 - dark) + 0.045 * Math.min(1, e));
        const combined = alpha + (1 - alpha) * veil;
        const mix = veil / (combined || 1);
        this.rgba[i] += (((fogColor >> 16) & 255) - this.rgba[i]) * mix;
        this.rgba[i + 1] += (((fogColor >> 8) & 255) - this.rgba[i + 1]) * mix;
        this.rgba[i + 2] += ((fogColor & 255) - this.rgba[i + 2]) * mix;
        this.rgba[i + 3] = 255 * combined;
      } else this.rgba[i + 3] = 255 * alpha;
    }
    this.changed.length = 0;
    return true;
  }
}
