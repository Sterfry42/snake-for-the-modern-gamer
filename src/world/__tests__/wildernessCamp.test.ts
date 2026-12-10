import { describe, expect, it } from 'vitest';
import { tryPlaceWildernessCamp } from '../wildernessCamp.js';
import { createRng } from '../../core/rng.js';

describe('wilderness campsite placement', () => {
  it('never overwrites water or a reserved cell', () => {
    const layout = Array.from({ length: 30 }, (_, y) =>
      Array.from({ length: 30 }, () => (y === 12 ? '~' : '.')),
    );
    const original = layout.map((row) => row.join(''));
    const forbidden = new Set(['10,10', '10,11']);
    const rng = createRng('wilderness-camp-test');
    let first = true;
    const random = () => {
      if (first) {
        first = false;
        return 0.08;
      }
      return rng();
    };
    const camp = tryPlaceWildernessCamp(layout, '10,10,0', 'verdigris-basin', random, forbidden);
    expect(camp?.kind).toBe('fishing');
    expect(layout[12]?.join('')).toBe(original[12]);
    expect(camp?.protectedCells.every((p) => !forbidden.has(`${p.x},${p.y}`))).toBe(true);
    expect(camp?.residents).toHaveLength(1);
  });

  it('does not force camps into a blocked room', () => {
    const layout = Array.from({ length: 25 }, () => Array<string>(25).fill('#'));
    expect(
      tryPlaceWildernessCamp(layout, '9,9,0', 'verdigris-basin', () => 0, new Set()),
    ).toBeUndefined();
  });
});
