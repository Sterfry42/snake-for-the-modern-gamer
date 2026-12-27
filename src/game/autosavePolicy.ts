/**
 * Policy for event-triggered autosaves.
 *
 * The 30-second timer is the backstop; room changes and quest completions
 * are the meaningful moments a player would actually want restored. The
 * throttle keeps a snake that camps a room doorway from rewriting storage
 * on every step.
 */

export const DEFAULT_EVENT_AUTOSAVE_MIN_INTERVAL_MS = 15_000;

/** True when an event-triggered autosave should fire now. */
export function shouldEventAutosave(
  now: number,
  lastEventAutosaveAt: number | null,
  minIntervalMs: number = DEFAULT_EVENT_AUTOSAVE_MIN_INTERVAL_MS,
): boolean {
  return lastEventAutosaveAt === null || now - lastEventAutosaveAt >= minIntervalMs;
}

/** Human label for the most recent autosave, relative to `now` (epoch ms). */
export function formatLastAutosaveLabel(timestamp: number | null, now: number): string {
  if (timestamp === null) return '';
  const elapsed = Math.max(0, now - timestamp);
  if (elapsed < 15_000) return 'Autosaved just now';
  if (elapsed < 60_000) return `Autosaved ${Math.floor(elapsed / 1000)}s ago`;
  if (elapsed < 60 * 60_000) return `Autosaved ${Math.floor(elapsed / 60_000)}m ago`;
  return `Autosaved ${Math.floor(elapsed / 3_600_000)}h ago`;
}
