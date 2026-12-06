/** Shared ranking and repetition policy for every generic NPC voice surface. */
export interface VoiceSelectionOptions<T, K> {
  key(choice: T): K;
  score?(choice: T): number;
  recent?: readonly K[];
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
  return pool[Math.floor(options.random() * pool.length)] ?? pool[0];
}
