import { describe, expect, it } from 'vitest';
import { filterShopOffers } from '../shopSearch.js';

const offers = [
  { id: 'styles:crimson', category: 'styles', label: 'Crimson Coat', note: 'A very red coat' },
  { id: 'hats:straw', category: 'hats', label: 'Straw Hat', note: 'Sun-shy', itemId: 'hat-straw' },
  {
    id: 'supply:apple',
    category: 'supplies',
    label: 'Wasabi Apple',
    note: 'Spicy snack',
    itemId: 'wasabi-apple',
  },
];

describe('filterShopOffers', () => {
  it('matches label, id, category, note, and itemId case-insensitively', () => {
    expect(filterShopOffers(offers, 'CRIMSON')).toHaveLength(1);
    expect(filterShopOffers(offers, 'styles')).toHaveLength(1);
    expect(filterShopOffers(offers, 'sun-shy')).toHaveLength(1);
    expect(filterShopOffers(offers, 'hat-straw')).toHaveLength(1);
  });
  it('returns all offers for empty or whitespace queries', () => {
    expect(filterShopOffers(offers, '   ')).toHaveLength(3);
  });
});
