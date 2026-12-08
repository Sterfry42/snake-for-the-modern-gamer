import type { Vector2Like } from '../core/math.js';
import { clampWanted, type WantedLevel } from './town.js';

export interface LawTier {
  label: string;
  officers: number;
  radioHops: number;
  searchMs: number;
  sightRadius: number;
}

const LAW_TIERS: Record<WantedLevel, LawTier> = {
  0: { label: 'Clear', officers: 0, radioHops: 0, searchMs: 0, sightRadius: 0 },
  1: { label: 'Questioning', officers: 1, radioHops: 0, searchMs: 15_000, sightRadius: 6 },
  2: { label: 'Pursuit', officers: 2, radioHops: 0, searchMs: 25_000, sightRadius: 7 },
  3: { label: 'Town alarm', officers: 3, radioHops: 1, searchMs: 40_000, sightRadius: 8 },
  4: { label: 'Regional alert', officers: 4, radioHops: 1, searchMs: 60_000, sightRadius: 9 },
  5: { label: 'Manhunt', officers: 5, radioHops: 2, searchMs: 90_000, sightRadius: 10 },
  6: { label: 'Public enemy', officers: 6, radioHops: 3, searchMs: 120_000, sightRadius: 12 },
};

export function getLawTier(level: WantedLevel): LawTier {
  return LAW_TIERS[level];
}

export function lawEnforcementMode(level: number): 'none' | 'fine' | 'combat' {
  const wanted = clampWanted(level);
  return wanted >= 3 ? 'combat' : wanted > 0 ? 'fine' : 'none';
}

export function lawFineCost(level: number): number {
  return 8 + clampWanted(level) * 7;
}

export function formatWantedStars(level: number): string {
  const wanted = clampWanted(level);
  return '★'.repeat(wanted) + '☆'.repeat(6 - wanted);
}

export interface RegionalLawResponse {
  originTownId: string;
  wantedLevel: WantedLevel;
  responseLevel: WantedLevel;
  hops: number;
}

export interface RegionalPursuit extends RegionalLawResponse {
  officerIds: string[];
  lastKnownRoomId: string;
  lastKnownPosition: Vector2Like;
  lastSeenAtMs: number;
}

/** Only the issuing town owns a criminal record. A radio alert is a derived response. */
export function resolveRegionalLawResponse(
  destination: string,
  records: ReadonlyMap<string, WantedLevel>,
  roads: Iterable<readonly [string, string]>,
): RegionalLawResponse | undefined {
  const neighbors = new Map<string, Set<string>>();
  for (const [a, b] of roads) {
    if (!neighbors.has(a)) neighbors.set(a, new Set());
    if (!neighbors.has(b)) neighbors.set(b, new Set());
    neighbors.get(a)?.add(b);
    neighbors.get(b)?.add(a);
  }
  // Breadth-first from the receiving town: six stars can reach three road links.
  const queue = [{ townId: destination, hops: 0 }];
  const visited = new Set([destination]);
  const responses: RegionalLawResponse[] = [];
  for (let index = 0; index < queue.length; index += 1) {
    const { townId, hops } = queue[index]!;
    const wantedLevel = records.get(townId) ?? 0;
    if (wantedLevel > 0 && hops <= getLawTier(wantedLevel).radioHops) {
      responses.push({
        originTownId: townId,
        wantedLevel,
        responseLevel: clampWanted(wantedLevel - hops),
        hops,
      });
    }
    if (hops === getLawTier(6).radioHops) continue;
    for (const neighbor of neighbors.get(townId) ?? []) {
      if (visited.has(neighbor)) continue;
      visited.add(neighbor);
      queue.push({ townId: neighbor, hops: hops + 1 });
    }
  }
  return responses.sort(
    (a, b) =>
      b.responseLevel - a.responseLevel ||
      a.hops - b.hops ||
      a.originTownId.localeCompare(b.originTownId),
  )[0];
}
