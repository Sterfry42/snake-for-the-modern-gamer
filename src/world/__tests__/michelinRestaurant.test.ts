import { describe, it, expect } from 'vitest';
import { tryPlaceMichelinRestaurant } from '../michelinRestaurant.js';

function blankLayout(cols: number, rows: number): string[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => '.'));
}

describe('Michelin three-star restaurant structure generation', () => {
  it('places a valid three-star restaurant', () => {
    const grid = { cols: 32, rows: 32, cell: 32 };
    const layout = blankLayout(grid.cols, grid.rows);

    const result = tryPlaceMichelinRestaurant(layout, grid, () => 0.5);

    expect(result).not.toBeNull();
    expect(result?.stars).toBe(3);
    expect(result?.restaurantName).toBeTruthy();
    expect(result?.bounds.width).toBe(16);
    expect(result?.bounds.height).toBe(12);
  });

  it('returns null when the room is too small', () => {
    const grid = { cols: 8, rows: 8, cell: 32 };
    const layout = blankLayout(grid.cols, grid.rows);

    expect(tryPlaceMichelinRestaurant(layout, grid, () => 0.5)).toBeNull();
  });

  it('places host and chef inside bounds with a star sign and entrance', () => {
    const grid = { cols: 32, rows: 32, cell: 32 };
    const layout = blankLayout(grid.cols, grid.rows);
    const result = tryPlaceMichelinRestaurant(layout, grid, () => 0.5);

    if (!result) {
      throw new Error('Expected placement to succeed');
    }
    for (const person of [result.host, result.chef]) {
      expect(person.x).toBeGreaterThanOrEqual(result.bounds.left);
      expect(person.x).toBeLessThan(result.bounds.left + result.bounds.width);
      expect(person.y).toBeGreaterThanOrEqual(result.bounds.top);
      expect(person.y).toBeLessThan(result.bounds.top + result.bounds.height);
    }
    expect(layout[result.host.y]?.[result.host.x]).toBe('S');
    expect(layout[result.chef.y]?.[result.chef.x]).toBe('K');

    const signRow = layout[result.bounds.top + 1] ?? [];
    const sign = signRow.slice(result.bounds.left + 2, result.bounds.left + 5).join('');
    expect(sign).toBe('★★★');

    const doorX = result.bounds.left + Math.floor(result.bounds.width / 2);
    const doorY = result.bounds.top + result.bounds.height - 1;
    expect(layout[doorY]?.[doorX]).toBe('.');
  });
});
