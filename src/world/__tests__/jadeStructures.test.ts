import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { createRng } from '../../core/rng.js';
import { tryPlaceRamenStand } from '../ramenStand.js';

const grid = defaultGameConfig.grid;

function blank(): string[][] {
  return Array.from({ length: grid.rows }, () => Array<string>(grid.cols).fill('.'));
}

describe('Jade Peak structure placement', () => {
  it('keeps the ramen pool intact and puts the chef beside it', () => {
    const layout = blank();
    const stand = tryPlaceRamenStand(layout, grid, createRng('jade-ramen-regression'));
    expect(stand).not.toBeNull();
    if (!stand) throw new Error('Expected ramen stand placement');

    const water = layout.flatMap((row, y) =>
      [...row].flatMap((tile, x) => (tile === '~' ? [{ x, y }] : [])),
    );
    expect(water).toHaveLength(4);
    expect(layout[stand.chef.y][stand.chef.x]).toBe('G');
    expect(water.some((cell) => cell.x === stand.chef.x && cell.y === stand.chef.y)).toBe(false);
  });
});
