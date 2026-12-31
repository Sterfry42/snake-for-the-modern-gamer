import { describe, expect, it } from 'vitest';
import { pullDirectionFromHeld } from '../touchPull.js';

describe('fishing touch pull', () => {
  it('reels left and right from held axes', () => {
    expect(pullDirectionFromHeld(true, false)).toBe(-1);
    expect(pullDirectionFromHeld(false, true)).toBe(1);
  });

  it('is neutral when nothing is held', () => {
    expect(pullDirectionFromHeld(false, false)).toBe(0);
  });

  it('is neutral when both are held, not a re-assertion of the last press', () => {
    expect(pullDirectionFromHeld(true, true)).toBe(0);
  });
});
