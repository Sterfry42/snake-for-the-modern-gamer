import type { WildernessResident } from '../world/wildernessCamp.js';
import { contestRemainingMs } from '../world/timedContest.js';

export const FISHING_DERBY_QUEST_ID = 'fishing-derby';
export const FISHING_DERBY_FLAG = 'fishing.derby';
export const FISHING_DERBY_DURATION_MS = 180_000;

export interface FishingDerby {
  roomId: string;
  startedAtMs: number;
  playerCatches: number;
  opponents: Array<{ name: string; intervalMs: number }>;
  result?: 'won' | 'lost';
}

export function startFishingDerby(
  roomId: string,
  nowMs: number,
  residents: readonly WildernessResident[],
): FishingDerby {
  return {
    roomId,
    startedAtMs: nowMs,
    playerCatches: 0,
    opponents: residents.map((resident, index) => ({
      name: resident.name,
      intervalMs: 34_000 + index * 6_000,
    })),
  };
}

export function derbyRemainingMs(derby: FishingDerby, nowMs: number): number {
  return contestRemainingMs(derby.startedAtMs, FISHING_DERBY_DURATION_MS, nowMs);
}

export function derbyStandings(derby: FishingDerby, nowMs: number) {
  const elapsed = FISHING_DERBY_DURATION_MS - derbyRemainingMs(derby, nowMs);
  return [
    { name: 'You', catches: derby.playerCatches },
    ...derby.opponents.map((opponent) => ({
      name: opponent.name,
      catches: Math.floor(elapsed / opponent.intervalMs),
    })),
  ].sort((a, b) => b.catches - a.catches);
}

export function recordDerbyCatch(derby: FishingDerby, roomId: string, nowMs: number): FishingDerby {
  if (derby.result || roomId !== derby.roomId || derbyRemainingMs(derby, nowMs) === 0) {
    return derby;
  }
  return { ...derby, playerCatches: derby.playerCatches + 1 };
}

export function finishFishingDerby(derby: FishingDerby, nowMs: number): FishingDerby {
  if (derby.result || derbyRemainingMs(derby, nowMs) > 0) return derby;
  const bestOpponent = Math.max(
    0,
    ...derbyStandings(derby, nowMs)
      .filter((entry) => entry.name !== 'You')
      .map((entry) => entry.catches),
  );
  return { ...derby, result: derby.playerCatches > bestOpponent ? 'won' : 'lost' };
}
