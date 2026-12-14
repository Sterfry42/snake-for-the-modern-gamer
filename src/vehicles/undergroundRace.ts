import { RACETRACK_ROUTE, racetrackAddress, subworldRoomId } from '../world/subworldAddress.js';
import { contestElapsedMs, contestRemainingMs } from '../world/timedContest.js';

export const UNDERGROUND_RACE_FLAG = 'caves.race';
export const UNDERGROUND_RACE_DURATION_MS = 180_000;
export const UNDERGROUND_RACE_LAPS = 3;
export interface UndergroundRace {
  instanceId: string;
  carId: string;
  startedAtMs: number;
  gates: number;
  result?: 'won' | 'lost';
  elapsedMs?: number;
  /** New races time full laps between repeated crossings of the same start line. */
  fullLapTiming?: boolean;
}
const rivalFinishMs = [85_000, 105_000, 125_000];

export function raceStandings(race: UndergroundRace, nowMs: number): { name: string; laps: number }[] {
  const elapsed = race.elapsedMs ?? contestElapsedMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs);
  return [{ name: 'You', laps: Math.floor(Math.max(0, race.gates - (race.fullLapTiming ? 1 : 0)) / RACETRACK_ROUTE.length) },
    ...rivalFinishMs.map((finish, index) => ({ name: ['Turbo Tom', 'Pitstop Pete', 'The Mole'][index]!,
      laps: Math.min(UNDERGROUND_RACE_LAPS, Math.floor(elapsed / (finish / UNDERGROUND_RACE_LAPS))) }))]
    .sort((a, b) => b.laps - a.laps);
}

export function raceRoomCrossing(race: UndergroundRace | undefined, from: string, to: string, carId: string, nowMs: number): UndergroundRace | undefined {
  const address = racetrackAddress(from);
  if (!address) return race;
  const root = address.instanceId;
  const route = RACETRACK_ROUTE.map((coord) => subworldRoomId(root, coord));
  if (!race || race.result || race.instanceId !== root) {
    if (from !== route[0] || to !== route[1]) return race;
    return { instanceId: root, carId, startedAtMs: nowMs, gates: 1, fullLapTiming: true };
  }
  if (race.carId !== carId || !contestRemainingMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs) ||
    from !== route[race.gates % route.length] || to !== route[(race.gates + 1) % route.length]) {
    return { ...race, result: 'lost', elapsedMs: contestElapsedMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs) };
  }
  const gates = race.gates + 1;
  if (gates < UNDERGROUND_RACE_LAPS * route.length + (race.fullLapTiming ? 1 : 0)) return { ...race, gates };
  const elapsedMs = nowMs - race.startedAtMs;
  return { ...race, gates, elapsedMs, result: elapsedMs < Math.min(...rivalFinishMs) ? 'won' : 'lost' };
}
/** Live presentation reads the same gates and clock as the contest itself. */
export function raceHudText(
  race: UndergroundRace | undefined,
  roomId: string,
  nowMs: number,
): string | undefined {
  const address = racetrackAddress(roomId);
  if (!address) return undefined;
  if (!race || race.instanceId !== address.instanceId) {
    return 'GRAND PRIX | Drive east across the start line';
  }
  const standings = raceStandings(race, nowMs);
  const laps = standings.find((entry) => entry.name === 'You')?.laps ?? 0;
  const elapsed = race.elapsedMs ?? contestElapsedMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs);
  const heading = race.result === 'won' ? 'FIRST PLACE' : race.result === 'lost' ? 'RACE ENDED' : 'GRAND PRIX';
  const rivals = standings.filter((entry) => entry.name !== 'You').map((entry) => `${entry.name}: ${entry.laps}`).join(' | ');
  return `${heading} | ${laps}/${UNDERGROUND_RACE_LAPS} laps | ${(elapsed / 1000).toFixed(1)}s\n${rivals}`;
}

export function expireRace(race: UndergroundRace, nowMs: number): UndergroundRace {
  return race.result || contestRemainingMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs)
    ? race : { ...race, result: 'lost', elapsedMs: contestElapsedMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs) };
}
