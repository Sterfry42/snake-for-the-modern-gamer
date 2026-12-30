import { describe, expect, it } from 'vitest';
import { clothingFit, footwearAt, snakeClothing } from '../../../inventory/snakeClothing.js';
import { clothingPiece } from '../snakeClothingRecipe.js';

describe('snake clothing', () => {
  const gear = { cloak: 'cloak-firebreak', jeans: true };

  it('fits the shortest snakes without drawing denim over the cloak', () => {
    const pieces = (n: number) =>
      Array.from({ length: n }, (_, i) => clothingPiece(clothingFit(n), gear, i));
    expect(pieces(3)).toEqual([undefined, 'short', 'shorts']);
    expect(pieces(4)).toEqual([undefined, 'short', 'shorts', undefined]);
    expect(pieces(7)).toEqual([undefined, 'collar', 'hem', 'waist', 'cuff', undefined, undefined]);
  });

  it('keeps a gap between each end of a long snake and the opposite garment', () => {
    expect(clothingFit(600)).toEqual({ span: 20, waist: 578, end: 598 });
    for (let length = 3; length <= 600; length++) {
      const fit = clothingFit(length);
      expect(fit.span).toBeGreaterThan(0);
      expect(fit.span).toBeLessThanOrEqual(20);
      expect(fit.waist).toBeGreaterThan(fit.span);
      expect(fit.end - fit.waist).toBe(fit.span);
      if (length >= 7) expect(length - fit.end).toBe(2);
    }
  });

  it('overrides only the front pair and restores boots without gloves', () => {
    const outfit = { gloves: 'gloves-mason', boots: 'boots-quick' };
    expect(footwearAt(outfit, 0)).toBe('gloves-mason');
    expect(footwearAt(outfit, 1)).toBe('boots-quick');
    expect(footwearAt({ boots: outfit.boots }, 0)).toBe('boots-quick');
    expect(footwearAt({ gloves: outfit.gloves }, 1)).toBeUndefined();
    expect(snakeClothing({ getEquipped: () => 'unmapped' })).toBeUndefined();
  });
  it('leaves unrelated equipment out of the sprite', () => {
    expect(
      snakeClothing({ getEquipped: (slot) => (slot === 'cloak' ? 'unknown-cloak' : undefined) }),
    ).toBeUndefined();
    expect(
      snakeClothing({ getEquipped: (slot) => (slot === 'belt' ? 'jeans-perfect-fit' : undefined) })
        ?.jeans,
    ).toBe(true);
  });
});
