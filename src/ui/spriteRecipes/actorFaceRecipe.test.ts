import { describe, expect, it } from 'vitest';
import { actorFacePalette, actorFaceTextureSize, buildActorFacePixels } from './actorFaceRecipe.js';

describe('resident face sprites', () => {
  const base = {
    robeColor: '#536d94',
    trimColor: '#d4e4ff',
    outlineColor: '#182338',
    eyeColor: '#fffdf5',
  };

  it('covers the mouth and preserves contrasting blinking eyes for bandits', () => {
    const palette = actorFacePalette('bandit:1', base, false, true);
    const idle = buildActorFacePixels(palette, 'idle');
    const blink = buildActorFacePixels(palette, 'blink');
    expect(idle.get('2,3')).toBe('#fff1bd');
    expect(blink.get('2,3')).toBe(palette.outlineColor);
    expect(idle.get('3,5')).toBe(palette.robeColor);
    expect(idle.get('4,5')).toBe(palette.robeColor);
  });

  it('preserves the core face and outlines accessories across identities', () => {
    for (let i = 0; i < 100; i += 1) {
      const palette = actorFacePalette(`resident-${i}`, base, i % 2 === 0);
      expect(actorFacePalette(`resident-${i}`, base, i % 2 === 0)).toEqual(palette);
      const pixels = buildActorFacePixels(palette, 'idle');
      expect(pixels.get('2,3')).toBe(base.eyeColor);
      expect(pixels.get('5,3')).toBe(base.eyeColor);
      expect(pixels.get('3,5')).toBe(base.trimColor);
      expect(pixels.get('4,5')).toBe(base.trimColor);
      for (const [key, color] of pixels) {
        const [x, y] = key.split(',').map(Number);
        expect(x + 3).toBeGreaterThanOrEqual(0);
        expect(y + 3).toBeGreaterThanOrEqual(0);
        expect(x + 3).toBeLessThan(14);
        expect(y + 3).toBeLessThan(14);
        if (color === base.outlineColor) continue;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          expect(pixels.has(`${x + dx},${y + dy}`)).toBe(true);
        }
      }
    }
    expect(actorFaceTextureSize(24)).toBe(42);
  });
});
