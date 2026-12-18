import { describe, expect, it } from 'vitest';
import { createDefaultAtmosphereState } from '../world/atmosphereSystem.js';
import { resolveAtmosphereForBiomeId } from '../world/atmosphereResolver.js';
import type { RoomSnapshot } from '../world/types.js';
import { RoomLighting, SAMPLES, sunlight, objectShadows } from './roomLighting.js';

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
  it('keeps low objects close to the ground and projects taller objects farther', () => {
    const v = view();
    v.state.dayPhase = 'dawn';
    v.state.phaseProgress = 0.25;
    const { apple, snake, actor, car } = objectShadows({}, v);
    const length = ({ dx, dy }: typeof snake) => Math.hypot(dx, dy);
    expect(length(apple)).toBeLessThan(length(snake));
    expect(length(snake)).toBeCloseTo(0.15);
    expect(snake.alpha).toBeLessThanOrEqual(0.22);
    expect(length(actor)).toBeGreaterThan(length(snake));
    expect(length(car)).toBeGreaterThan(length(actor));
    v.state.dayPhase = 'day';
    v.state.phaseProgress = 0.5;
    expect(length(objectShadows({}, v).snake)).toBeLessThan(0.05);
  });

  it('projects taller wizard tower walls without filling the open doorway', () => {
    const room = field().room;
    const tower: RoomSnapshot = {
      ...room,
      ruins: [
        {
          id: 'tower',
          kind: 'wizardTower',
          condition: 'intact',
          bounds: { left: 3, top: 2, width: 2, height: 1 },
          cells: [
            { x: 3, y: 2 },
            { x: 4, y: 2 },
          ],
        },
      ],
    };
    const layout = ['.......', '.......', '...#...'];
    const wall = new RoomLighting({ ...room, layout });
    const high = new RoomLighting({ ...tower, layout });
    const v = view();
    v.state.dayPhase = 'day';
    v.state.phaseProgress = 0.5;
    wall.update(v, 0);
    high.update(v, 0);
    expect(pixel(high, 3)[3]).toBeGreaterThan(pixel(wall, 3)[3]);
    expect(pixel(high, 4)[3]).toBe(0);
  });

  it('moves the snake shadow with the sun and keeps a contact shadow indoors and at night', () => {
    const v = view();
    v.state.dayPhase = 'dawn';
    v.state.phaseProgress = 0.28;
    expect(objectShadows({}, v).snake.dx).toBeLessThan(0);
    v.state.dayPhase = 'dusk';
    v.state.phaseProgress = 0.72;
    expect(objectShadows({}, v).snake.dx).toBeGreaterThan(0);
    v.shelterMode = 'interior';
    const contact = objectShadows({}, v).snake;
    expect(contact.dx).toBe(0);
    expect(contact.alpha).toBeGreaterThan(0);
    v.shelterMode = 'exposed';
    v.state.dayPhase = 'night';
    expect(objectShadows({}, v).snake).toEqual(contact);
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
