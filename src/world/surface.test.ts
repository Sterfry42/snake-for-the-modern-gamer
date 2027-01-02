import { describe, expect, it } from 'vitest';
import { createHeadlessScenario } from '../test/headless/headlessScenario.js';
import { SurfaceWater, unpackSurface, materialAt } from './surface.js';
import { SurfaceMap } from '../ui/surfaceMap.js';
import { createDefaultAtmosphereState } from './atmosphereSystem.js';
import type { RoomSnapshot } from './types.js';

function fixture() {
  const game = createHeadlessScenario({ seed: 'wet-benchmark' }).game;
  const room = game.getCurrentRoom();
  room.layout = Array.from({ length: 24 }, () => '.'.repeat(32));
  room.biomeId = 'amber-dunes';
  room.town = undefined;
  const water = new SurfaceWater({ cols: 32, rows: 24 });
  return { room, game, water };
}
const storm = {
  state: { ...createDefaultAtmosphereState(7), weatherIntensity: 1 },
  localVisual: 'monsoon' as const,
  sheltered: false,
};
function read(water: SurfaceWater, room: RoomSnapshot) {
  const cells = new Uint8Array(768);
  expect(unpackSurface(water.projection([room.id])[room.id], cells)).toBe(true);
  return cells;
}
describe('surface water', () => {
  it('records the removed tail and restores exact marks through game saves, including old dry saves', () => {
    const { game, room } = fixture();
    game.placeSnakeBodyAtLocal(room.id, { x: 7, y: 8 }, { x: 1, y: 0 });
    game.actionStep(false);
    const maps = game.getSurfaceMaps();
    expect(maps[room.id]).toBeTruthy();
    expect(game.getSceneClientState().surfaces).toEqual(maps);
    const save = JSON.parse(JSON.stringify(game.getSaveData()));
    expect(game.loadFromSaveData(save)).toBe(true);
    expect(game.getSurfaceMaps()).toEqual(maps);
    delete save.surfaces;
    expect(game.loadFromSaveData(save)).toBe(true);
    expect(game.getSurfaceMaps()).toEqual({});
  });
  it('connects sand impressions, skips clean uploads and clears old pixels', () => {
    const { room, water } = fixture();
    expect(materialAt(room, 1, 0)).toBe('sand');
    const map = new SurfaceMap(room);
    const rgba = new Uint8ClampedArray(map.width * map.height * 4);
    water.contact(room, 1, 0, 'a');
    water.contact(room, 2, 0, 'a');
    const code = water.projection([room.id])[room.id];
    expect(map.update(code, rgba)).toBe(true);
    expect(map.update(code, rgba)).toBe(false);
    expect(rgba[(map.width + 5) * 4 + 3]).toBeGreaterThan(0);
    water.advance(16000, () => {});
    expect(water.save()).toBeUndefined();
    map.update('', rgba);
    expect(rgba.some(Boolean)).toBe(false);
  });
  it('keeps wet carry per snake, fades and respects barriers and shelter', () => {
    const { room, water } = fixture();
    room.biomeId = 'verdigris-basin';
    room.layout[0] = '~#' + '.'.repeat(30);
    expect(materialAt(room, 1, 0)).toBe('wall');
    water.advance(1000, (emit) => emit(room, { ...storm, sheltered: true }));
    expect(water.save()).toBeUndefined();
    water.contact(room, 0, 0, 'a');
    water.contact(room, 2, 0, 'b');
    for (let x = 3; x < 20; x++) water.contact(room, x, 0, 'a');
    const cells = read(water, room);
    expect(cells[2]).toBe(0);
    expect(cells[3]).toBeGreaterThan(cells[7]);
    expect(cells[19]).toBe(0);
    water.advance(30000, (emit) => emit(room, { ...storm, sheltered: true }));
    expect(water.save()).toBeUndefined();
  });
  it('accumulates deterministic rain once per occupied room and bounds world history', () => {
    const { room, water } = fixture();
    room.biomeId = 'mosaic-coast';
    room.layout[0] = '#~' + '.'.repeat(30);
    const second = new SurfaceWater({ cols: 32, rows: 24 });
    for (let k = 0; k < 20; k++) {
      water.advance(250, (emit) => {
        emit(room, storm);
        emit(room, storm);
      });
      second.advance(250, (emit) => emit(room, storm));
    }
    const cells = read(water, room);
    expect(cells).toEqual(read(second, room));
    expect(cells[0] + cells[1]).toBe(0);
    expect(cells.some((v) => v >= 11)).toBe(true);
    for (let k = 0; k < 25; k++)
      water.advance(250, (emit) => emit({ ...room, id: k + ',0,0' }, storm));
    const saved = water.save();
    expect(saved?.length).toBeLessThanOrEqual(3);
    expect(JSON.stringify(saved).length).toBeLessThanOrEqual(3072);
    second.restore(saved);
    expect(second.save()).toEqual(saved);
    second.restore([['bad', 's!']]);
    expect(second.save()).toBeUndefined();
  });
  it('keeps water volume bounded when crossing a puddle and round trips mixed maps', () => {
    const { room, water } = fixture();
    room.biomeId = 'mosaic-coast';
    water.restore([
      [room.id, 'd' + btoa(String.fromCharCode(12) + String.fromCharCode(2).repeat(767))],
    ]);
    for (let x = 0; x < 6; x++) water.contact(room, x, 0, 'a');
    const cells = read(water, room);
    expect(cells.reduce((sum, v) => sum + (v & 15), 0)).toBe(12 + 2 * 767);
    expect(cells[1] >> 4).toBeGreaterThan(0);
    const saved = water.save();
    water.restore(saved);
    expect(read(water, room)).toEqual(cells);
  });
  it('uses the actual environment clock', () => {
    const { room, game } = fixture();
    room.biomeId = 'rainforest';
    game.forceAtmosphereWeather('storm');
    game.updateAtmosphere(250);
    expect(game.getSurfaceMaps()[room.id]).toBeTruthy();
  });
});
