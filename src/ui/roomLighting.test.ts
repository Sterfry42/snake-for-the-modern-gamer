import { describe, expect, it } from 'vitest';
import { createDefaultAtmosphereState } from '../world/atmosphereSystem.js';
import { resolveAtmosphereForBiomeId } from '../world/atmosphereResolver.js';
import type { RoomSnapshot } from '../world/types.js';
import { RoomLighting, SAMPLES, sunlight, snakeShadow } from './roomLighting.js';

function field(row = '...#...') {
  const room: RoomSnapshot = {
    id: '-2,1,0',
    layout: ['...#...', row, '...#...'],
    portals: [],
    biomeId: 'elderwood-maze',
    biomeTitle: 'Forest',
    backgroundColor: 0,
    wallColor: 0,
    wallOutlineColor: 0,
  };
  return new RoomLighting(room);
}
function view() {
  const result = resolveAtmosphereForBiomeId('elderwood-maze', createDefaultAtmosphereState());
  result.darkness.darknessAlpha = 0;
  return result;
}
function pixel(f: RoomLighting, x: number, y = 1) {
  const i = 4 * ((y * SAMPLES + 1) * f.width + x * SAMPLES + 1);
  return f.rgba.slice(i, i + 4);
}
describe('room light transport', () => {
  it('moves the snake shadow with the sun and keeps a contact shadow indoors and at night', () => {
    const v = view();
    v.state.dayPhase = 'dawn';
    v.state.phaseProgress = 0.28;
    expect(snakeShadow({}, v).dx).toBeLessThan(0);
    v.state.dayPhase = 'dusk';
    v.state.phaseProgress = 0.72;
    expect(snakeShadow({}, v).dx).toBeGreaterThan(0);
    v.shelterMode = 'interior';
    const contact = snakeShadow({}, v);
    expect(contact.dx).toBe(0);
    expect(contact.alpha).toBeGreaterThan(0);
    v.shelterMode = 'exposed';
    v.state.dayPhase = 'night';
    expect(snakeShadow({}, v)).toEqual(contact);
  });

  it('casts west at sunrise and east at sunset, with shorter shadows at midday', () => {
    const f = field(),
      v = view();
    v.state.dayPhase = 'dawn';
    v.state.phaseProgress = 0.28;
    f.update(v, 0);
    expect(pixel(f, 1)[3]).toBeGreaterThan(pixel(f, 5)[3]);
    v.state.dayPhase = 'day';
    v.state.phaseProgress = 0.5;
    f.update(v, 0);
    expect(pixel(f, 1)[3]).toBe(0);
    v.state.dayPhase = 'dusk';
    v.state.phaseProgress = 0.72;
    f.update(v, 0);
    expect(pixel(f, 5)[3]).toBeGreaterThan(pixel(f, 1)[3]);
  });
  it('weakens in overcast weather and excludes sky from interiors and caves', () => {
    const v = view(),
      f = field();
    expect(sunlight({ ...v.state, globalWeather: 'storm' }).opacity).toBeLessThan(
      sunlight(v.state).opacity,
    );
    for (const shelter of ['interior', 'underground'] as const) {
      v.shelterMode = shelter;
      f.update(v, 0);
      expect(f.rgba.some((n) => n > 0)).toBe(false);
    }
  });
  it('lights the facing wall, occludes the far tile and transmits through an opening', () => {
    const f = field(),
      doorway = field('.......'),
      v = view();
    v.state.dayPhase = 'night';
    v.darkness.darknessAlpha = 0.9;
    const lamp = {
      id: 'player',
      roomId: '-2,1,0',
      x: 1,
      y: 1,
      radiusTiles: 8,
      intensity: 1,
      color: 0xff8400,
      kind: 'lantern' as const,
    };
    v.darkness.lightSources = [lamp];
    f.update(v, 0);
    doorway.update(v, 0);
    expect(pixel(f, 3)[3]).toBeLessThan(pixel(f, 5)[3]);
    expect(pixel(doorway, 5)[3]).toBeLessThan(pixel(f, 5)[3]);
    expect(pixel(f, 1)[0]).toBeGreaterThan(pixel(f, 1)[2]);
    expect(f.update(v, 400)).toBe(false);
    lamp.x = 5;
    expect(f.update(v, 400)).toBe(true);
    expect(pixel(f, 5)[3]).toBeLessThan(pixel(f, 1)[3]);
    lamp.roomId = '3,4,0';
    f.update(v, 400);
    expect(pixel(f, 5)[3]).toBe(pixel(f, 1)[3]);
  });
});
