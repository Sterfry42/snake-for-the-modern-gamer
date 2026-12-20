import { describe, expect, it } from 'vitest';
import { generateCave } from '../caves/caveGenerator.js';
import { createDefaultAtmosphereState } from '../world/atmosphereSystem.js';
import { resolveAtmosphereForBiomeId } from '../world/atmosphereResolver.js';
import type { LightSource } from '../world/atmosphereTypes.js';
import type { RoomSnapshot } from '../world/types.js';
import { RoomLighting, SAMPLES, sunlight, objectShadows } from './roomLighting.js';
import { roomFixtures, vehicleLights, fixturePower } from './worldLights.js';

function room(id = 'a'): RoomSnapshot {
  return {
    id,
    layout: Array<string>(9).fill('.........'),
    biomeId: 'verdigris-basin',
    portals: [],
    backgroundColor: 0,
    wallColor: 0,
    wallOutlineColor: 0,
    biomeTitle: 'Field',
  };
}
const view = () =>
  resolveAtmosphereForBiomeId('verdigris-basin', {
    ...createDefaultAtmosphereState(),
    dayPhase: 'night',
  });
function pixel(f: RoomLighting, x: number, y = 4) {
  const i = ((y * SAMPLES + 1) * f.width + x * SAMPLES + 1) * 4;
  return Array.from(f.rgba.slice(i, i + 4));
}
const lamp = (): LightSource => ({
  id: 'l',
  roomId: 'a',
  x: 4,
  y: 4,
  color: 0xffb364,
  intensity: 0.9,
  radiusTiles: 5,
  kind: 'lantern',
});
describe('world lighting', () => {
  it('keeps daylight out of underground towns even at midday', () => {
    const r = room();
    r.biomeId = 'sable-depths';
    r.layout[4] = '...###...';
    const f = new RoomLighting(r);
    const v = resolveAtmosphereForBiomeId(r.biomeId, {
      ...createDefaultAtmosphereState(),
      phaseProgress: 0.35,
    });
    f.update(v, 0);
    const midday = f.rgba.slice();
    expect(objectShadows(r, v).actor.dx).toBe(0);
    v.state.dayPhase = 'night';
    f.update(v, 0);
    expect(f.rgba).toEqual(midday);
  });
  it('subdues the contact rim on the sun-facing side of a wall', () => {
    const r = room();
    r.layout[4] = '....#....';
    const f = new RoomLighting(r);
    const v = resolveAtmosphereForBiomeId(r.biomeId, {
      ...createDefaultAtmosphereState(),
      dayPhase: 'dawn',
      phaseProgress: 0.42,
    });
    f.update(v, 0);
    const edge = 4 * ((4 * SAMPLES + 1) * f.width + 5 * SAMPLES) + 3;
    expect(f.rgba[edge] - pixel(f, 6)[3]).toBeLessThan(6);
    expect(pixel(f, 3)[3]).toBeGreaterThan(f.rgba[edge] + 20);
  });
  it('changes cloud opacity without turning the sun and caches the mist between ticks', () => {
    const state = {
      ...createDefaultAtmosphereState(),
      phaseProgress: 0.32,
      globalWeather: 'fog' as const,
      weatherIntensity: 1,
    };
    const weak = sunlight({ ...state, weatherIntensity: 0.35 }),
      strong = sunlight(state);
    expect(strong.dx).toBe(weak.dx);
    expect(strong.dy).toBe(weak.dy);
    expect(strong.opacity).toBeLessThan(weak.opacity);
    const v = resolveAtmosphereForBiomeId('verdigris-basin', state);
    const f = new RoomLighting(room());
    f.update(v, 0);
    const still = f.rgba.slice();
    expect(f.update(v, 180)).toBe(false);
    expect(f.update(v, 1500)).toBe(true);
    expect(f.rgba).not.toEqual(still);
    v.particles.density = 0;
    f.update(v, 2000);
    expect(f.update(v, 3000)).toBe(false);
  });
  it('holds a readable night and reserves blackout for specific biomes and severe storms', () => {
    const night = view();
    expect(night.darkness.darknessAlpha).toBeCloseTo(0.23);
    const storm = { ...night.state, globalWeather: 'storm' as const, weatherIntensity: 1 };
    expect(
      resolveAtmosphereForBiomeId('verdigris-basin', storm).darkness.darknessAlpha,
    ).toBeLessThanOrEqual(0.35);
    expect(
      resolveAtmosphereForBiomeId('fungal-grotto', storm).darkness.darknessAlpha,
    ).toBeGreaterThan(0.9);
    expect(
      resolveAtmosphereForBiomeId('fungal-grotto', night.state).darkness.darknessAlpha,
    ).toBeLessThan(0.6);
    expect(
      resolveAtmosphereForBiomeId('sable-depths', night.state).darkness.darknessAlpha,
    ).toBeGreaterThan(0.9);
  });
  it('has matching brightness either side of the four clear phase boundaries', () => {
    const phases = ['dawn', 'day', 'dusk', 'night'] as const;
    for (const [i, phase] of phases.entries()) {
      const at = (dayPhase: typeof phase, phaseProgress: number) =>
        resolveAtmosphereForBiomeId('verdigris-basin', {
          ...createDefaultAtmosphereState(),
          dayPhase,
          phaseProgress,
        }).darkness.darknessAlpha;
      expect(at(phase, 1)).toBe(at(phases[(i + 1) % 4], 0));
    }
  });
  it('keeps its incremental buffer equivalent to a fresh render after movement, recoloring and removal', () => {
    const f = new RoomLighting(room()),
      v = view(),
      l = lamp();
    v.darkness.lightSources = [l, { ...lamp(), id: 'steady', x: 6 }];
    for (let i = 0; i < 80; i++) {
      l.x = i % 9;
      l.y = (i * 7) % 9;
      l.radiusTiles = 3 + (i % 4);
      l.color = i % 2 ? 0xffdd88 : 0xaa44ff;
      if (i === 79) v.darkness.lightSources = [];
      f.update(v, 0);
      const fresh = new RoomLighting(room());
      fresh.update(v, 0);
      expect(f.rgba.every((n, k) => Math.abs(n - fresh.rgba[k]) <= 1)).toBe(true);
    }
    expect(f.update(v, 500)).toBe(false);
  });
  it('casts across a visible seam and respects a wall in the source room', () => {
    const v = view(),
      f = new RoomLighting(room('b')),
      left = room();
    v.darkness.lightSources = [{ ...lamp(), x: 7 }];
    f.update(v, 0);
    const unlit = pixel(f, 0)[3];
    f.update(v, 0, [{ x: -9, y: 0, field: new RoomLighting(left) }]);
    expect(pixel(f, 0)[3]).toBeLessThan(unlit);
    left.layout.fill('........#');
    f.update(v, 0, [{ x: -9, y: 0, field: new RoomLighting(left) }]);
    expect(pixel(f, 0)[3]).toBe(unlit);
    f.update(v, 0);
    expect(pixel(f, 0)[3]).toBe(unlit);
  });
  it('turns the phone cone without leaving stale light and casts one local shadow away', () => {
    const v = view(),
      f = new RoomLighting(room()),
      l = { ...lamp(), cone: { x: 1, y: 0 } };
    v.darkness.lightSources = [l];
    f.update(v, 0);
    expect(pixel(f, 6)[3]).toBeLessThan(pixel(f, 2)[3]);
    expect(f.localShadow(6.5, 4.5, 1)?.dx).toBeGreaterThan(0);
    l.cone.x = -1;
    f.update(v, 0);
    expect(pixel(f, 2)[3]).toBeLessThan(pixel(f, 6)[3]);
  });
  it('does not light an empty parked car and follows vehicle heading', () => {
    const lights: LightSource[] = [];
    const car = { x: 3, y: 2, id: 'car', angle: 0, health: 5 };
    vehicleLights(car, 'a', false, true, lights);
    expect(lights).toHaveLength(0);
    vehicleLights(car, 'a', true, true, lights);
    expect(lights).toHaveLength(2);
    expect(lights[0].cone?.y).toBe(-1);
  });
  it('places emitters on terrain, without editing the layout or inventing signs on empty floors', () => {
    const r = room();
    r.biomeId = 'neon-underpass';
    expect(roomFixtures(r)).toHaveLength(0);
    r.layout[0] = '#########';
    const saved = structuredClone(r);
    const fixtures = roomFixtures(r);
    expect(fixtures[0].art).toBe('sign');
    expect(fixtures).toEqual(roomFixtures(r));
    expect(r).toEqual(saved);
  });
  it('switches street lamps on at dusk and off during daylight', () => {
    const r = room();
    r.townRoad = {
      id: 'road',
      townIds: ['l', 'r'],
      offset: 0,
      totalLength: 8,
      points: [
        { x: 0, y: 4 },
        { x: 8, y: 4 },
      ],
    };
    const post = roomFixtures(r)[0];
    expect(post.art).toBe('post');
    expect(fixturePower(post, view())).toBe(1);
    expect(
      fixturePower(post, resolveAtmosphereForBiomeId(r.biomeId, createDefaultAtmosphereState())),
    ).toBe(0);
  });
  it('gives the pitch black treasure cave only a tiny exit marker', () => {
    const result = generateCave({
      caveId: 'cave:4,4,0:0',
      parentRoomId: '4,4,0',
      templateId: 'pitchBlackTreasure',
      grid: { cols: 32, rows: 24, cell: 16 },
      worldSeed: 'lighting',
      returnPosition: { x: 16, y: 20 },
    });
    const lights = roomFixtures(result.room);
    expect(lights).toHaveLength(1);
    expect(lights[0].radiusTiles).toBeLessThan(2);
  });
});
