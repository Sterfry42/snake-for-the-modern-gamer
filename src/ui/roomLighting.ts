import type {
  LightSource,
  ResolvedAtmosphereView,
  AtmosphereState,
} from '../world/atmosphereTypes.js';
import type { RoomSnapshot } from '../world/types.js';
import { isSolidTile } from '../world/tiles.js';
import { isTownBuildingExterior } from '../world/town.js';

// A filtered texel spans a third of a tile, independent of display scale.
export const SAMPLES = 3;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function sunlight(
  state: Pick<AtmosphereState, 'dayPhase' | 'phaseProgress' | 'globalWeather' | 'skyEvent'>,
) {
  const phase = { dawn: 0, day: 1, dusk: 2, night: 3 }[state.dayPhase];
  // Follow the game's phases. At dawn the sun is in the east (+x); north is up.
  const t = Math.round(clamp((phase + state.phaseProgress) / 3) * 240) / 240;
  const angle = t * Math.PI;
  const altitude = Math.sin(angle) * 1.27;
  const length = Math.min(6, 1 / Math.tan(Math.max(0.01, altitude)));
  const cloud = {
    clear: 1,
    wind: 0.92,
    rain: 0.38,
    storm: 0.16,
    fog: 0.18,
    coldfront: 0.64,
    heatwave: 1,
  }[state.globalWeather];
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

export function objectShadows(
  room: Pick<RoomSnapshot, 'layer' | 'cave'>,
  view: ResolvedAtmosphereView,
) {
  const sun = sunlight(view.state);
  const direct = !room.layer && !room.cave && view.shelterMode === 'exposed' && sun.opacity > 0;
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

type Lamp = Pick<LightSource, 'x' | 'y' | 'radiusTiles' | 'intensity' | 'color' | 'flicker'>;
interface Beam {
  key: string;
  indices: number[];
  power: number[];
}

/** Room-local, presentation only. No world generation, RNG or actor state writes. */
export class RoomLighting {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8ClampedArray;
  private readonly heights: Float32Array;
  private readonly shade: Float32Array;
  private readonly energy: Float32Array;
  private readonly fixtures: Lamp[] = [];
  private readonly doorLights: Lamp[] = [];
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
    this.energy = new Float32Array(size * 4);
    this.rgba = new Uint8ClampedArray(size * 4);
    const lamp = (
      x: number,
      y: number,
      radiusTiles: number,
      color: number,
      intensity: number,
      flicker = false,
    ) => this.fixtures.push({ x, y, radiusTiles, color, intensity, flicker });
    for (let y = 0; y < room.layout.length; y++)
      for (let x = 0; x < cols; x++) {
        const tile = room.layout[y][x];
        this.heights[y * cols + x] = isTownBuildingExterior(room, x, y)
          ? 3.5
          : isSolidTile(tile)
            ? 1.25
            : 0;
        if (tile === '.' && room.ruinDecorations?.[x + ',' + y]?.variant === 'candle')
          lamp(x, y, 3.5, 0xffae51, 0.78, true);
        if (tile === 'L' && (room.wildernessCamp || room.layer))
          lamp(x, y, 4.5, 0xffad60, 0.86, true);
      }
    for (const site of room.ruins ?? []) {
      if (site.kind !== 'church' || site.condition === 'cleared') continue;
      const x = site.bounds.left + Math.floor(site.bounds.width / 2),
        y = site.bounds.top + 2;
      lamp(x, y, 3.5, 0xffbe54, 0.74, true);
    }
    // Only surviving perimeter walls are tall. The open floor and door
    // must still transmit light inside the walkable tower.
    for (const site of room.ruins ?? []) {
      if (room.layer || site.kind !== 'wizardTower' || site.condition === 'cleared') continue;
      for (const { x, y } of site.cells) {
        if (room.layout[y]?.[x] === '#') this.heights[y * cols + x] = TOWER_HEIGHT;
      }
    }
    for (const building of room.town?.buildings ?? []) {
      if (
        room.layer ||
        building.roomId !== room.id ||
        building.hidden ||
        !building.enterable ||
        building.kind === 'guildAccess'
      )
        continue;
      const arcane = building.kind === 'wizardShop' || building.kind === 'potionMaker';
      this.doorLights.push({
        ...building.door,
        radiusTiles: 3.2,
        intensity: 0.68,
        color: arcane ? 0xb89aff : 0xffcb80,
      });
    }
    for (const tree of room.vegetation ?? [])
      if (tree.ambientTree)
        this.heights[tree.y * cols + tree.x] = 2.5 + (tree.canopySize ?? 3) * 0.28;
    for (const fire of room.goblinCamp?.fires ?? []) lamp(fire.x, fire.y, 5, 0xff923d, 1, true);
    if (room.layer) lamp(room.layer.exit.x, room.layer.exit.y, 5, 0xffdfa2, 0.8);
    if (room.cave && room.cave.templateId !== 'pitchBlackTreasure')
      lamp(room.cave.exit.x, room.cave.exit.y, 4, 0xb7daff, 0.65);
  }
  private heightAt(x: number, y: number) {
    const cols = this.width / SAMPLES;
    return x < 0 || y < 0 || x >= cols || y >= this.height / SAMPLES
      ? 0
      : this.heights[Math.floor(y) * cols + Math.floor(x)];
  }
  private projectSun(sun: ReturnType<typeof sunlight>) {
    const key = [sun.dx, sun.dy, sun.opacity].join('/');
    if (key === this.sunKey) return;
    this.sunKey = key;
    this.shade.fill(0);
    if (!sun.opacity) return;
    const distance = Math.hypot(sun.dx, sun.dy);
    const dx = (sun.dx / distance) * 0.45,
      dy = (sun.dy / distance) * 0.45;
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++) {
        const px = (x + 0.5) / SAMPLES,
          py = (y + 0.5) / SAMPLES;
        const z = this.heightAt(px, py);
        for (let i = 1; i * 0.45 < distance * TOWER_HEIGHT; i++) {
          const u = px - i * dx,
            v = py - i * dy;
          if (u < 0 || v < 0 || u >= this.width / SAMPLES || v >= this.height / SAMPLES) break;
          const excess = (this.heightAt(u, v) - z) * distance - i * 0.45;
          if (excess > 0) {
            this.shade[y * this.width + x] =
              sun.opacity * (0.55 + 0.45 * clamp(excess)) * (1 - 0.012 * i);
            break;
          }
        }
      }
  }
  private beam(id: string, light: Lamp) {
    const { x, y, radiusTiles: r } = light;
    const key = [x, y, r].join('/');
    const cached = this.beams.get(id);
    if (cached?.key === key) return cached;
    const indices: number[] = [],
      power: number[] = [];
    // The receiving surface is lit. Only intervening tiles occlude it.
    for (
      let j = Math.max(0, Math.floor((y - r) * SAMPLES));
      j < Math.min(this.height, (y + r + 1) * SAMPLES);
      j++
    )
      for (
        let i = Math.max(0, Math.floor((x - r) * SAMPLES));
        i < Math.min(this.width, (x + r + 1) * SAMPLES);
        i++
      ) {
        const dx = (i + 0.5) / SAMPLES - x - 0.5,
          dy = (j + 0.5) / SAMPLES - y - 0.5;
        const d = Math.hypot(dx, dy);
        if (d >= r) continue;
        const steps = Math.ceil(d * 3);
        let visible = true;
        for (let k = 1; k < steps; k++) {
          const u = Math.floor(x + 0.5 + (dx * k) / steps),
            v = Math.floor(y + 0.5 + (dy * k) / steps);
          if (
            (u === Math.floor(x) && v === Math.floor(y)) ||
            (u === Math.floor(i / SAMPLES) && v === Math.floor(j / SAMPLES))
          )
            continue;
          if (this.heightAt(u, v)) {
            visible = false;
            break;
          }
        }
        if (!visible) continue;
        indices.push((j * this.width + i) * 4);
        const f = d / r;
        power.push((1 - f * f) ** 2 / (1 + 2 * f * f));
      }
    const result = { key, indices, power };
    this.beams.set(id, result);
    return result;
  }
  update(view: ResolvedAtmosphereView, ms: number) {
    const sun = sunlight(view.state);
    const inside = this.room.layer || this.room.cave || view.shelterMode !== 'exposed';
    if (inside) sun.opacity = 0;
    const dark = Math.max(
      view.darkness.darknessAlpha,
      this.room.layer?.kind === 'ruinInterior'
        ? 0.38
        : this.room.layer?.kind === 'townInterior'
          ? 0.16
          : 0,
    );
    const lights = view.darkness.lightSources.filter((l) => l.roomId === this.room.id);
    const evening = view.state.dayPhase !== 'day' || dark > 0.25;
    const flicker = lights.some((l) => l.flicker) || this.fixtures.some((l) => l.flicker);
    const tick = flicker ? Math.floor(ms / 100) : 0;
    const key = [
      sun.opacity && sun.dx,
      sun.opacity && sun.dy,
      sun.opacity,
      dark,
      tick,
      evening,
      JSON.stringify(lights),
    ].join(':');
    if (key === this.frameKey) return false;
    this.frameKey = key;
    this.projectSun(sun);
    this.energy.fill(0);
    const live = new Set<string>();
    const add = (light: Lamp, id: string) => {
      if (light.radiusTiles <= 0 || light.intensity <= 0) return;
      live.add(id);
      const beam = this.beam(id, light);
      const intensity =
        light.intensity *
        (light.flicker ? 0.95 + 0.05 * Math.sin(tick * 0.6 + light.x * 1.7 + light.y) : 1);
      const red = (light.color >> 16) & 255,
        green = (light.color >> 8) & 255,
        blue = light.color & 255;
      for (let j = 0; j < beam.indices.length; j++) {
        const i = beam.indices[j],
          value = beam.power[j] * intensity;
        this.energy[i] += red * value;
        this.energy[i + 1] += green * value;
        this.energy[i + 2] += blue * value;
        this.energy[i + 3] += value;
      }
    };
    if (evening) this.doorLights.forEach((l, i) => add(l, 'door:' + i));
    this.fixtures.forEach((lamp, i) => add(lamp, 'fixture:' + i));
    for (const light of lights) add(light, light.id);
    for (const id of this.beams.keys()) if (!live.has(id)) this.beams.delete(id);
    for (let i = 0; i < this.rgba.length; i += 4) {
      const e = this.energy[i + 3],
        shadow = this.shade[i / 4];
      const ambient = dark + (1 - dark) * shadow;
      const dim = ambient * (1 - Math.min(0.97, e * 1.4));
      const glow = Math.min(0.2, e * (0.06 + 0.17 * ambient));
      const alpha = dim + glow * (1 - dim);
      const blend = (glow * (1 - dim)) / (alpha * e || 1);
      const base = dim / (alpha || 1);
      this.rgba[i] = base * (shadow ? 18 : 3) + blend * this.energy[i];
      this.rgba[i + 1] = base * (shadow ? 27 : 8) + blend * this.energy[i + 1];
      this.rgba[i + 2] = base * (shadow ? 51 : 21) + blend * this.energy[i + 2];
      this.rgba[i + 3] = 255 * alpha;
    }
    return true;
  }
}
