/**
 * Search-box state for list UIs.
 *
 * Pure on purpose: the overlay and scene pass `KeyboardEvent.key` in and
 * refresh their own surface when `handleKey` reports a change. This is the
 * only place the Backspace/Escape/type rules live, so new searchable
 * surfaces don't copy them.
 */

export const DEFAULT_TEXT_LENGTH = 40;

export function normalizeSearchQuery(query: string): string {
  return query.trim().toLowerCase();
}

export function searchMatches(values: readonly (string | undefined)[], query: string): boolean {
  const needle = normalizeSearchQuery(query);
  if (!needle) return true;
  return values.some((value) => value?.toLowerCase().includes(needle));
}

export function filterBySearch<T>(
  entries: readonly T[],
  query: string,
  values: (entry: T) => readonly (string | undefined)[],
): T[] {
  const needle = normalizeSearchQuery(query);
  if (!needle) return [...entries];
  return entries.filter((entry) => searchMatches(values(entry), needle));
}

export class TextSearchState {
  private currentQuery = '';

  constructor(private readonly maxLength: number = DEFAULT_TEXT_LENGTH) {}

  get query(): string {
    return this.currentQuery;
  }

  reset(): void {
    this.currentQuery = '';
  }

  /**
   * Apply one keyboard event's `key`. Returns true when the key belongs
   * to the search box (including a Backspace on an empty query) and the
   * caller should refresh.
   */
  handleKey(key: string): boolean {
    if (key === 'Backspace') {
      this.currentQuery = this.currentQuery.slice(0, -1);
      return true;
    }
    if (key === 'Escape' && this.currentQuery) {
      this.currentQuery = '';
      return true;
    }
    if (key.length === 1 && this.currentQuery.length < this.maxLength) {
      this.currentQuery += key;
      return true;
    }
    return false;
  }
}
