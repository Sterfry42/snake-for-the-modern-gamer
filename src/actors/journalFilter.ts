/**
 * Filter the pause menu People journal by free text.
 *
 * Matches names, roles, factions, moods, and memory facts. Structural on
 * purpose so the journal entries stay owned by their source module.
 */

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
  const needle = query.trim().toLowerCase();
  if (!needle) return [...entries];
  return entries.filter((entry) => {
    const haystacks = [
      entry.name,
      entry.role,
      entry.faction ?? '',
      entry.mood,
      ...entry.memories,
      ...entry.knownFacts,
    ];
    return haystacks.some((field) => field.toLowerCase().includes(needle));
  });
}
