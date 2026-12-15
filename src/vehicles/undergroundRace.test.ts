import { describe, expect, it } from 'vitest';
import { RACETRACK_ROUTE, racetrackNeighbor, subworldRoomId } from '../world/subworldAddress.js';
import { getCarCollisionRooms, resolveCarRoomPosition } from './carPhysics.js';
import { raceRoomCrossing, type UndergroundRace } from './undergroundRace.js';

describe('underground race', () => {
  const root = 'cave:4,5,0:0:track';
  const route = RACETRACK_ROUTE.map((coord) => subworldRoomId(root, coord));
  const grid = { cols: 32, rows: 24 };
  it('connects only the intended local seams and never the surface', () => {
    expect(racetrackNeighbor(root, 1, 0)).toBe(route[1]);
    expect(racetrackNeighbor(route[1]!, 0, 1)).toBeUndefined();
    expect(racetrackNeighbor(root, -1, 0)).toBeUndefined();
    const car = { roomId: root, x: 31.5, y: 10, angle: 0 };
    expect(resolveCarRoomPosition(car, car, grid).car.roomId).toBe(route[1]);
    expect(
      getCarCollisionRooms(car, grid, [
        { x: 31, y: 10 },
        { x: 32, y: 10 },
      ]).get(route[1]!),
    ).toEqual([{ x: 0, y: 10 }]);
  });
  it('requires all gates in order, in the same car, for three laps', () => {
    let race: UndergroundRace | undefined;
    for (let gate = 0; gate < 19; gate++) {
      race = raceRoomCrossing(race, route[gate % 6]!, route[(gate + 1) % 6]!, 'car', gate * 3000);
    }
    expect(race?.result).toBe('won');
    expect(race?.elapsedMs).toBe(54_000);
    const start = raceRoomCrossing(undefined, root, route[1]!, 'car', 0);
    expect(raceRoomCrossing(start, route[1]!, root, 'car', 1000)?.result).toBe('lost');
    expect(raceRoomCrossing(start, route[1]!, route[2]!, 'different', 1000)?.result).toBe('lost');
  });
});
