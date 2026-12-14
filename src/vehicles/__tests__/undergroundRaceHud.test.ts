import { describe, expect, it } from 'vitest';
import {
  raceHudText,
  raceRoomCrossing,
  expireRace,
  raceOpponentPoses,
  damageRaceOpponent,
  raceStandings,
} from '../undergroundRace.js';
import { RACETRACK_ROUTE, subworldRoomId } from '../../world/subworldAddress.js';

describe('underground race HUD', () => {
  const root = 'cave:0,0,0:0:track';
  const route = RACETRACK_ROUTE.map((coord) => subworldRoomId(root, coord));

  it('counts a complete circuit after crossing the starting line again', () => {
    let race = raceRoomCrossing(undefined, route[0]!, route[1]!, 'loaner', 1000);
    expect(raceHudText(race, route[1]!, 1000)).toContain('0/3 laps');
    for (let gate = 1; gate <= route.length; gate++) {
      race = raceRoomCrossing(
        race,
        route[gate % route.length]!,
        route[(gate + 1) % route.length]!,
        'loaner',
        1000 + gate * 1000,
      );
    }
    expect(raceHudText(race, route[1]!, 7000)).toContain('1/3 laps');
  });

  it('projects three independently moving rival hulls and persists damage', () => {
    const race = raceRoomCrossing(undefined, route[0]!, route[1]!, 'loaner', 1000)!;
    const grid = { cols: 32, rows: 24 };
    const initial = raceOpponentPoses(race, 1000, grid);
    expect(initial).toHaveLength(3);
    expect(new Set(initial.map((car) => car.id)).size).toBe(3);
    expect(new Set(initial.map((car) => car.raceRival?.color)).size).toBe(3);
    const later = raceOpponentPoses(race, 9000, grid);
    expect(later[0]?.roomId).not.toBe(initial[0]?.roomId);
    expect(later.every((car) => route.includes(car.roomId) && Number.isFinite(car.angle))).toBe(
      true,
    );
    const hit = damageRaceOpponent(race, initial[0]!.id, 1);
    expect(raceOpponentPoses(hit, 9000, grid)[0]?.health).toBe(initial[0]!.health - 1);
    const wrecked = damageRaceOpponent(hit, initial[0]!.id, 99);
    expect(raceOpponentPoses(wrecked, 9000, grid)).toHaveLength(2);
    expect(raceStandings(wrecked, 9000).find((entry) => entry.name === 'Turbo Tom')?.retired).toBe(
      true,
    );
    expect(raceHudText(wrecked, route[1]!, 9000)).toContain('Turbo Tom: DNF');
  });

  it('freezes the final time after expiry', () => {
    const started = raceRoomCrossing(undefined, route[0]!, route[1]!, 'loaner', 1000)!;
    const expired = expireRace(started, 181000);
    expect(expired.result).toBe('lost');
    expect(raceHudText(expired, route[1]!, 181000)).toBe(raceHudText(expired, route[1]!, 250000));
  });
});
