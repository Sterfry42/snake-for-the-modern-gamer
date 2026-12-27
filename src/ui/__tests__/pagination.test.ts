import { describe, expect, it } from 'vitest';
import { pageNavOptions, paginate } from '../pagination.js';

describe('paginate', () => {
  it('slices five rows per page by default', () => {
    expect(paginate([1, 2, 3, 4, 5, 6], 0)).toEqual({
      page: 0,
      pageCount: 2,
      items: [1, 2, 3, 4, 5],
    });
    expect(paginate([1, 2, 3, 4, 5, 6], 1)).toEqual({ page: 1, pageCount: 2, items: [6] });
  });
  it('clamps out-of-range pages and handles empty lists', () => {
    expect(paginate([1, 2], 99)).toEqual({ page: 0, pageCount: 1, items: [1, 2] });
    expect(paginate([], 3)).toEqual({ page: 0, pageCount: 1, items: [] });
  });
});

describe('pageNavOptions', () => {
  it('emits Previous and More only when a neighbor page exists', () => {
    expect(pageNavOptions({ prefix: 'p', page: 0, pageCount: 1 })).toEqual([]);
    expect(pageNavOptions({ prefix: 'p', page: 0, pageCount: 2 }).map((o) => o.id)).toEqual([
      'p:1',
    ]);
    expect(pageNavOptions({ prefix: 'p', page: 1, pageCount: 3 }).map((o) => o.id)).toEqual([
      'p:0',
      'p:2',
    ]);
  });
  it('honors custom titles and descriptions', () => {
    const [prev] = pageNavOptions({
      prefix: 'cards-page',
      page: 1,
      pageCount: 2,
      previousTitle: 'Previous Cards',
    });
    expect(prev).toMatchObject({ id: 'cards-page:0', title: 'Previous Cards' });
  });
});
