import { describe, expect, it } from 'vitest';
import { raceHudText, raceRoomCrossing, expireRace } from '../undergroundRace.js';
import { RACETRACK_ROUTE, subworldRoomId } from '../../world/subworldAddress.js';

describe('underground race HUD', () => {
  const root = 'cave:0,0,0:0:track';
  const route = RACETRACK_ROUTE.map((coord) => subworldRoomId(root, coord));

  it('counts a complete circuit after crossing the starting line again', () => {
    let race = raceRoomCrossing(undefined, route[0]!, route[1]!, 'loaner', 1000);
    expect(raceHudText(race, route[1]!, 1000)).toContain('0/3 laps');
    for (let gate = 1; gate <= route.length; gate++) {
      race = raceRoomCrossing(race, route[gate % route.length]!, route[(gate + 1) % route.length]!, 'loaner', 1000 + gate * 1000);
    }
    expect(raceHudText(race, route[1]!, 7000)).toContain('1/3 laps');
  });

  it('freezes the final time after expiry', () => {
    const started = raceRoomCrossing(undefined, route[0]!, route[1]!, 'loaner', 1000)!;
    const expired = expireRace(started, 181000);
    expect(expired.result).toBe('lost');
    expect(raceHudText(expired, route[1]!, 181000)).toBe(raceHudText(expired, route[1]!, 250000));
  });
});
