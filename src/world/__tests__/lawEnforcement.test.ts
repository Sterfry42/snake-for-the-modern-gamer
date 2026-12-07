import { describe, expect, it } from 'vitest';
import { lawEnforcementMode, lawFineCost } from '../regionalLaw.js';

describe('regional enforcement', () => {
  it('questions low-level offenders and fights at three stars or higher', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(lawEnforcementMode)).toEqual([
      'none',
      'fine',
      'fine',
      'combat',
      'combat',
      'combat',
      'combat',
    ]);
    expect(lawFineCost(1)).toBe(15);
    expect(lawFineCost(2)).toBe(22);
    expect(lawFineCost(6)).toBe(50);
  });
});
