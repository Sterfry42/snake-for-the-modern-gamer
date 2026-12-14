import type { ActorMemory } from '../actorTypes.js';
import type { ActorConversationResult } from './voiceTypes.js';

/** Shared ranking and repetition policy for every generic NPC voice surface. */
export interface VoiceSelectionOptions<T, K> {
  key(choice: T): K;
  score?(choice: T): number;
  recent?: readonly K[];
  globalRecent?: readonly K[];
  nearTop?: number;
  expandFreshBy?: number;
  canExpand?(choice: T): boolean;
  random(): number;
}

export function selectVoiceCandidate<T, K>(
  choices: readonly T[],
  options: VoiceSelectionOptions<T, K>,
): T | undefined {
  if (choices.length === 0) return undefined;
  const recent = options.recent ?? [];
  const scored = choices.map((choice) => ({ choice, score: options.score?.(choice) ?? 0 }));
  const highest = Math.max(...scored.map((item) => item.score));
  const best = scored
    .filter((item) => item.score >= highest - (options.nearTop ?? 0))
    .map((item) => item.choice);
  const fresh = best.filter((choice) => !recent.includes(options.key(choice)));
  const expandFreshBy = options.expandFreshBy;
  const expanded =
    fresh.length > 0 || expandFreshBy === undefined
      ? fresh
      : scored
          .filter(
            (item) =>
              item.score >= highest - expandFreshBy &&
              !recent.includes(options.key(item.choice)) &&
              (options.canExpand?.(item.choice) ?? true),
          )
          .map((item) => item.choice);
  const rotation =
    expanded.length > 0 ? expanded : best.filter((choice) => options.key(choice) !== recent[0]);
  const pool = rotation.length > 0 ? rotation : best;
  const global = options.globalRecent ?? [];
  const freshGlobal = pool.filter((choice) => !global.includes(options.key(choice)));
  // Keep urgent context, but prefer an eligible alternative within that context.
  const expandedGlobal = freshGlobal.length
    ? freshGlobal
    : scored
        .filter(
          ({ choice, score }) =>
            score >= highest - (options.expandFreshBy ?? options.nearTop ?? 0) &&
            !recent.includes(options.key(choice)) &&
            !global.includes(options.key(choice)) &&
            (options.canExpand?.(choice) ?? true),
        )
        .map(({ choice }) => choice);
  const alternativesGlobal = pool.filter((choice) => options.key(choice) !== global[0]);
  const selectedPool = expandedGlobal.length
    ? expandedGlobal
    : alternativesGlobal.length
      ? alternativesGlobal
      : pool;
  return selectedPool[Math.floor(options.random() * selectedPool.length)] ?? selectedPool[0];
}

/** Normalize authored text, not the line ID, so copy-pasted variants share a cooldown. */
export function voiceTextKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

interface DiverseVoiceOptions<T> {
  group(choice: T): string;
  text(choice: T): string;
  score(choice: T): number;
  recent?: readonly string[];
  globalRecent?: readonly string[];
  recentGroups?: readonly string[];
  random(): number;
}

/**
 * Ordinary conversation is a lottery over topics, then lines. A larger voice
 * pack must not buy itself a larger share of conversations. Urgent reactions
 * belong in a separate eligible pool chosen by the caller.
 */
export function selectDiverseVoice<T>(
  choices: readonly T[],
  options: DiverseVoiceOptions<T>,
): T | undefined {
  if (choices.length === 0) return undefined;
  const recent = new Set(options.recent ?? []);
  const globalRecent = new Set(options.globalRecent ?? []);
  // Normalize each eligible line once, and compute its score only if it
  // survives the personal cooldown. Sorting must not rescore the catalog.
  const keyed = choices.map((choice) => ({ choice, key: voiceTextKey(options.text(choice)) }));
  const fresh = keyed.filter(({ key }) => !recent.has(key));
  const alternatives =
    fresh.length === 0 ? keyed.filter(({ key }) => key !== options.recent?.[0]) : [];
  const personalPool = fresh.length > 0 ? fresh : alternatives.length > 0 ? alternatives : keyed;
  const noImmediateRepeat = personalPool.filter(({ key }) => key !== options.globalRecent?.[0]);
  const pool = noImmediateRepeat.length > 0 ? noImmediateRepeat : personalPool;
  type RankedLine = { choice: T; score: number; weight: number };
  const groups = new Map<string, Map<string, RankedLine>>();
  for (const { choice, key } of pool) {
    const group = options.group(choice);
    const score = options.score(choice);
    let entries = groups.get(group);
    if (!entries) {
      entries = new Map();
      groups.set(group, entries);
    }
    const previous = entries.get(key);
    if (!previous || score > previous.score) {
      const weight =
        (1 + Math.max(0, Math.min(150, score)) / 30) * (globalRecent.has(key) ? 0.18 : 1);
      entries.set(key, { choice, score, weight });
    }
  }
  const weightedGroups = [...groups.entries()].map(([group, entries]) => {
    const lines = [...entries.values()];
    const recentIndex = options.recentGroups?.indexOf(group) ?? -1;
    const novelty = recentIndex < 0 ? 1 : recentIndex === 0 ? 0.2 : 0.55;
    return { lines, weight: lines.reduce((max, line) => Math.max(max, line.weight), 0) * novelty };
  });
  // Preserve stable ordering and the two seeded lottery draws.
  weightedGroups.sort((left, right) => right.weight - left.weight);
  const selectedGroup = weightedPick(weightedGroups, (group) => group.weight, options.random);
  if (!selectedGroup) return undefined;
  selectedGroup.lines.sort((left, right) => right.weight - left.weight);
  return weightedPick(selectedGroup.lines, (line) => line.weight, options.random)?.choice;
}

function weightedPick<T>(
  values: readonly T[],
  weight: (value: T) => number,
  random: () => number,
): T | undefined {
  const total = values.reduce((sum, value) => sum + weight(value), 0);
  let roll = random() * total;
  for (const value of values) {
    roll -= weight(value);
    if (roll < 0) return value;
  }
  return values[values.length - 1];
}

/** A witnessed claim must match the same memory as its event and tags. */
export function hasVoiceMemory(
  memories: readonly ActorMemory[],
  requirements: {
    memoryTags?: readonly string[];
    excludedMemoryTags?: readonly string[];
    memorySources?: readonly ActorMemory['source'][];
    worldEventTypes?: readonly string[];
  },
  roomNumber?: number,
): boolean {
  const { memoryTags, memorySources, worldEventTypes, excludedMemoryTags } = requirements;
  if (!memoryTags && !memorySources && !worldEventTypes && !excludedMemoryTags) return true;
  return memories.some(
    (memory) =>
      (roomNumber === undefined ||
        memory.expiresAtRoomNumber === undefined ||
        memory.expiresAtRoomNumber >= roomNumber) &&
      (!memoryTags || memoryTags.every((tag) => memory.tags.includes(tag))) &&
      (!excludedMemoryTags || !excludedMemoryTags.some((tag) => memory.tags.includes(tag))) &&
      (!memorySources || memorySources.includes(memory.source)) &&
      (!worldEventTypes || worldEventTypes.includes(memory.type)),
  );
}

/** Shared authority and headless coverage bookkeeping; old saves need no migration. */
export function conversationHistoryPatch(
  flags: Record<string, unknown>,
  actorId: string,
  result: ActorConversationResult,
): Record<string, unknown> {
  const prefix = `actor.conversation.`;
  const actorBucket = `${actorId}.${result.bucket}`;
  const recentKey = `${prefix}recent.${actorBucket}`;
  const countKey = `${prefix}count.${actorBucket}.${result.id}`;
  const totalKey = `${prefix}total.${actorBucket}`;
  const globalKey = `${prefix}globalRecent`;
  const rotate = (key: string, id: string, limit: number): string[] => {
    const raw = flags[key];
    const ids = Array.isArray(raw)
      ? raw.filter((value): value is string => typeof value === 'string')
      : [];
    return [id, ...ids.filter((value) => value !== id)].slice(0, limit);
  };
  const patch: Record<string, unknown> = {
    [`${prefix}last.${actorBucket}`]: result.id,
    [recentKey]: rotate(recentKey, result.id, 6),
    [globalKey]: rotate(globalKey, result.id, 24),
    'actor.voice.sharedRecentText': rotate(
      'actor.voice.sharedRecentText',
      voiceTextKey(result.line),
      24,
    ),
    [countKey]: Number(flags[countKey] ?? 0) + 1,
    [totalKey]: Number(flags[totalKey] ?? 0) + 1,
  };
  if (result.rumorId) {
    const rumorKey = `${prefix}recentRumors.${actorBucket}`;
    patch[rumorKey] = rotate(rumorKey, result.rumorId, 4);
  }
  return patch;
}
