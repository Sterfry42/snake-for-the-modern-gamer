/**
 * Filter the pause menu People journal by free text.
 *
 * Matches names, roles, factions, moods, and memory facts. Structural on
 * purpose so the journal entries stay owned by their source module.
 */

import { filterBySearch } from '../input/textSearch.js';

export interface ActorJournalEntryLike {
  name: string;
  role: string;
  faction?: string;
  mood: string;
  memories: string[];
  knownFacts: string[];
}

export function filterActors(
  entries: readonly ActorJournalEntryLike[],
  query: string,
): ActorJournalEntryLike[] {
  return filterBySearch(entries, query, (entry) => [
    entry.name,
    entry.role,
    entry.faction,
    entry.mood,
    ...entry.memories,
    ...entry.knownFacts,
  ]);
}
