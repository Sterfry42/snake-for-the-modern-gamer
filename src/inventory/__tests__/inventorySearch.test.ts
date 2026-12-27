import { describe, expect, it } from 'vitest';
import {
  filterInventoryItems,
  nextInventorySortMode,
  type InventorySearchEntry,
} from '../inventorySearch.js';

const entries: InventorySearchEntry[] = [
  { id: 'wasabi-apple', name: 'Wasabi Apple', category: 'food', count: 2 },
  { id: 'mochi-apple', name: 'Mochi Apple', category: 'food', count: 9 },
  { id: 'iron-dagger', name: 'Iron Dagger', category: 'weapon', count: 1 },
  { id: 'healing-potion', name: 'Healing Potion', category: 'consumable', count: 9 },
];

describe('inventorySearch', () => {
  it('matches by name, id, and category, case-insensitively', () => {
    expect(filterInventoryItems(entries, 'APPLE', 'name').map((e) => e.id)).toEqual([
      'mochi-apple',
      'wasabi-apple',
    ]);
    expect(filterInventoryItems(entries, 'potion', 'name').map((e) => e.id)).toEqual([
      'healing-potion',
    ]);
    expect(filterInventoryItems(entries, 'weapon', 'name').map((e) => e.id)).toEqual([
      'iron-dagger',
    ]);
    expect(filterInventoryItems(entries, 'zzz', 'name')).toEqual([]);
    expect(filterInventoryItems(entries, '  ', 'name')).toHaveLength(4);
  });

  it('sorts by name, count, and category', () => {
    expect(filterInventoryItems(entries, '', 'name').map((e) => e.id)).toEqual([
      'healing-potion',
      'iron-dagger',
      'mochi-apple',
      'wasabi-apple',
    ]);
    expect(filterInventoryItems(entries, '', 'count-desc').map((e) => e.id)).toEqual([
      'healing-potion',
      'mochi-apple',
      'wasabi-apple',
      'iron-dagger',
    ]);
    expect(filterInventoryItems(entries, '', 'count-asc')[0]?.id).toBe('iron-dagger');
    expect(filterInventoryItems(entries, '', 'category').map((e) => e.category)).toEqual([
      'consumable',
      'food',
      'food',
      'weapon',
    ]);
  });

  it('cycles sort modes', () => {
    expect(nextInventorySortMode('name')).toBe('count-desc');
    expect(nextInventorySortMode('category')).toBe('name');
  });
});
