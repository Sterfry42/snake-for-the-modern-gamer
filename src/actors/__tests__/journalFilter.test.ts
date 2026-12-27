import { describe, expect, it } from 'vitest';
import { filterActors, type ActorJournalEntryLike } from '../journalFilter.js';

const entries: ActorJournalEntryLike[] = [
  {
    name: 'Ada Lovelace',
    role: 'Blacksmith',
    faction: 'Civic',
    mood: 'Cheerful',
    memories: ['Owes you a favor'],
    knownFacts: [],
  },
  { name: 'Bob', role: 'Fisher', mood: 'Tense', memories: [], knownFacts: ['Knows the tide'] },
];

describe('filterActors', () => {
  it('matches names, roles, factions, moods, and facts', () => {
    expect(filterActors(entries, 'ada').map((e) => e.name)).toEqual(['Ada Lovelace']);
    expect(filterActors(entries, 'fisher').map((e) => e.name)).toEqual(['Bob']);
    expect(filterActors(entries, 'civic').map((e) => e.name)).toEqual(['Ada Lovelace']);
    expect(filterActors(entries, 'tense').map((e) => e.name)).toEqual(['Bob']);
    expect(filterActors(entries, 'tide').map((e) => e.name)).toEqual(['Bob']);
  });

  it('returns everything for a blank query and nothing for no match', () => {
    expect(filterActors(entries, '')).toHaveLength(2);
    expect(filterActors(entries, 'zzz')).toEqual([]);
  });
});
