import { describe, expect, it } from 'vitest';
import { clothingFit, snakeClothing } from '../../../inventory/snakeClothing.js';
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

  it('leaves unrelated equipment out of the sprite', () => {
    expect(
      snakeClothing({ getEquipped: (slot) => (slot === 'cloak' ? 'rain-umbrella' : undefined) }),
    ).toBeUndefined();
    expect(
      snakeClothing({ getEquipped: (slot) => (slot === 'belt' ? 'jeans-perfect-fit' : undefined) })
        ?.jeans,
    ).toBe(true);
  });
});
