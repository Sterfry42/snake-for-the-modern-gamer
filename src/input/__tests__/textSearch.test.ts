import { describe, expect, it } from 'vitest';
import { TextSearchState, filterBySearch, searchMatches } from '../textSearch.js';

describe('TextSearchState', () => {
  it('types, backspaces, and clears with Escape', () => {
    const state = new TextSearchState();
    expect(state.handleKey('a')).toBe(true);
    expect(state.handleKey('b')).toBe(true);
    expect(state.query).toBe('ab');
    state.handleKey('Backspace');
    expect(state.query).toBe('a');
    state.handleKey('Escape');
    expect(state.query).toBe('');
    expect(state.handleKey('Escape')).toBe(false);
  });
  it('enforces the length cap', () => {
    const state = new TextSearchState(2);
    state.handleKey('a');
    state.handleKey('b');
    expect(state.handleKey('c')).toBe(false);
  });
});

describe('search matching', () => {
  it('matches case-insensitively across fields', () => {
    expect(searchMatches(['Wasabi Apple', 'snack'], 'wasabi')).toBe(true);
    expect(searchMatches(['Wasabi Apple'], 'spicy')).toBe(false);
  });
  it('returns all entries for empty queries', () => {
    const items = [{ name: 'a' }, { name: 'b' }];
    expect(filterBySearch(items, '', (entry) => [entry.name])).toHaveLength(2);
  });
});
