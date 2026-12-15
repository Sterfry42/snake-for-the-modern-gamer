import { RACETRACK_ROUTE, racetrackAddress, subworldRoomId } from '../world/subworldAddress.js';
import { CAR_MAX_HEARTS, CAR_WIDTH_TILES, CAR_HEIGHT_TILES, type DrivingCarState } from './car.js';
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
  rivalDamage?: Record<string, number>;
}
const RIVALS = [
  { id: 'tom', name: 'Turbo Tom', finishMs: 85_000, color: 0xe35a43, lane: -2.6 },
  { id: 'pete', name: 'Pitstop Pete', finishMs: 105_000, color: 0xe5b94f, lane: 0 },
  { id: 'mole', name: 'The Mole', finishMs: 125_000, color: 0x8c69ce, lane: 2.6 },
] as const;

function rivalId(race: UndergroundRace, id: string): string {
  return `race-rival:${race.instanceId}:${id}`;
}

function rivalProgress(elapsed: number, index: number): number {
  const start = 1 - (index + 1) * 0.21;
  const finish = 1 + UNDERGROUND_RACE_LAPS * RACETRACK_ROUTE.length;
  return Math.min(
    finish,
    start + ((finish - start) * Math.max(0, elapsed)) / RIVALS[index]!.finishMs,
  );
}

export function raceStandings(
  race: UndergroundRace,
  nowMs: number,
): { name: string; laps: number; retired?: boolean }[] {
  const elapsed =
    race.elapsedMs ?? contestElapsedMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs);
  return [
    {
      name: 'You',
      laps: Math.floor(
        Math.max(0, race.gates - (race.fullLapTiming ? 1 : 0)) / RACETRACK_ROUTE.length,
      ),
    },
    ...RIVALS.map((rival, index) => ({
      name: rival.name,
      retired: (race.rivalDamage?.[rivalId(race, rival.id)] ?? 0) >= CAR_MAX_HEARTS,
      laps: Math.min(
        UNDERGROUND_RACE_LAPS,
        Math.floor(Math.max(0, rivalProgress(elapsed, index) - 1) / RACETRACK_ROUTE.length),
      ),
    })),
  ].sort(
    (a, b) =>
      Number('retired' in a && a.retired) - Number('retired' in b && b.retired) || b.laps - a.laps,
  );
}

/** Lane-following opponents share the race clock and ordered room circuit. Their
 * rotated vehicle hulls participate in normal collision queries and damage. */
export function raceOpponentPoses(
  race: UndergroundRace | undefined,
  nowMs: number,
  grid: { cols: number; rows: number },
): DrivingCarState[] {
  if (!race || race.result) return [];
  const elapsed = contestElapsedMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs);
  const route = RACETRACK_ROUTE;
  const center = { x: Math.floor(grid.cols / 2) + 0.5, y: Math.floor(grid.rows / 2) + 0.5 };
  return RIVALS.flatMap((rival, index) => {
    const id = rivalId(race, rival.id);
    const health = CAR_MAX_HEARTS - (race.rivalDamage?.[id] ?? 0);
    if (health <= 0 || elapsed >= rival.finishMs) return [];
    const progress = rivalProgress(elapsed, index);
    const roomIndex = Math.floor(progress) % route.length;
    const fraction = progress % 1;
    const current = route[roomIndex]!;
    const previous = route[(roomIndex + route.length - 1) % route.length]!;
    const next = route[(roomIndex + 1) % route.length]!;
    const incoming = { x: current.x - previous.x, y: current.y - previous.y };
    const outgoing = { x: next.x - current.x, y: next.y - current.y };
    const entry = {
      x: incoming.x > 0 ? 0 : incoming.x < 0 ? grid.cols : center.x + incoming.y * rival.lane,
      y: incoming.y > 0 ? 0 : incoming.y < 0 ? grid.rows : center.y - incoming.x * rival.lane,
    };
    const exit = {
      x: outgoing.x > 0 ? grid.cols : outgoing.x < 0 ? 0 : center.x + outgoing.y * rival.lane,
      y: outgoing.y > 0 ? grid.rows : outgoing.y < 0 ? 0 : center.y - outgoing.x * rival.lane,
    };
    // Quadratic through the middle of the chamber, smooth on corners.
    const middle = {
      x: center.x + ((incoming.y + outgoing.y) * rival.lane) / 2,
      y: center.y - ((incoming.x + outgoing.x) * rival.lane) / 2,
    };
    const t = fraction;
    const u = 1 - t;
    const x = u * u * entry.x + 2 * u * t * middle.x + t * t * exit.x;
    const y = u * u * entry.y + 2 * u * t * middle.y + t * t * exit.y;
    const dx = 2 * (u * (middle.x - entry.x) + t * (exit.x - middle.x));
    const dy = 2 * (u * (middle.y - entry.y) + t * (exit.y - middle.y));
    return [
      {
        id,
        roomId: subworldRoomId(race.instanceId, current),
        x: x - CAR_WIDTH_TILES / 2,
        y: y - CAR_HEIGHT_TILES / 2,
        angle: Math.atan2(dx, -dy),
        health,
        speed:
          (Math.hypot(dx, dy) *
            (1 + UNDERGROUND_RACE_LAPS * route.length - (1 - (index + 1) * 0.21))) /
          (rival.finishMs / 1000),
        activity: 'driving' as const,
        raceRival: { name: rival.name, color: rival.color },
      },
    ];
  });
}

export function damageRaceOpponent(
  race: UndergroundRace,
  id: string,
  amount: number,
): UndergroundRace {
  if (race.result || !RIVALS.some((rival) => rivalId(race, rival.id) === id)) return race;
  return {
    ...race,
    rivalDamage: {
      ...race.rivalDamage,
      [id]: Math.min(CAR_MAX_HEARTS, (race.rivalDamage?.[id] ?? 0) + amount),
    },
  };
}

export function raceRoomCrossing(
  race: UndergroundRace | undefined,
  from: string,
  to: string,
  carId: string,
  nowMs: number,
): UndergroundRace | undefined {
  const address = racetrackAddress(from);
  if (!address) return race;
  const root = address.instanceId;
  const route = RACETRACK_ROUTE.map((coord) => subworldRoomId(root, coord));
  if (!race || race.result || race.instanceId !== root) {
    if (from !== route[0] || to !== route[1]) return race;
    return { instanceId: root, carId, startedAtMs: nowMs, gates: 1, fullLapTiming: true };
  }
  if (
    race.carId !== carId ||
    !contestRemainingMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs) ||
    from !== route[race.gates % route.length] ||
    to !== route[(race.gates + 1) % route.length]
  ) {
    return {
      ...race,
      result: 'lost',
      elapsedMs: contestElapsedMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs),
    };
  }
  const gates = race.gates + 1;
  if (gates < UNDERGROUND_RACE_LAPS * route.length + (race.fullLapTiming ? 1 : 0))
    return { ...race, gates };
  const elapsedMs = nowMs - race.startedAtMs;
  return {
    ...race,
    gates,
    elapsedMs,
    result:
      elapsedMs <
      Math.min(
        ...RIVALS.filter(
          (rival) => (race.rivalDamage?.[rivalId(race, rival.id)] ?? 0) < CAR_MAX_HEARTS,
        ).map((rival) => rival.finishMs),
      )
        ? 'won'
        : 'lost',
  };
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
  const elapsed =
    race.elapsedMs ?? contestElapsedMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs);
  const heading =
    race.result === 'won' ? 'FIRST PLACE' : race.result === 'lost' ? 'RACE ENDED' : 'GRAND PRIX';
  const rivals = standings
    .filter((entry) => entry.name !== 'You')
    .map((entry) => `${entry.name}: ${entry.retired ? 'DNF' : entry.laps}`)
    .join(' | ');
  return `${heading} | ${laps}/${UNDERGROUND_RACE_LAPS} laps | ${(elapsed / 1000).toFixed(1)}s\n${rivals}`;
}

export function expireRace(race: UndergroundRace, nowMs: number): UndergroundRace {
  return race.result || contestRemainingMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs)
    ? race
    : {
        ...race,
        result: 'lost',
        elapsedMs: contestElapsedMs(race.startedAtMs, UNDERGROUND_RACE_DURATION_MS, nowMs),
      };
}
