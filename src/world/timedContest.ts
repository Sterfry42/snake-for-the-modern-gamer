/** Shared bounded world-clock timing for fishing derbies and racing. */
export function contestRemainingMs(startedAtMs: number, durationMs: number, nowMs: number): number {
  return Math.max(0, durationMs - Math.max(0, nowMs - startedAtMs));
}
export function contestElapsedMs(startedAtMs: number, durationMs: number, nowMs: number): number {
  return durationMs - contestRemainingMs(startedAtMs, durationMs, nowMs);
}
