import { describe, expect, it } from 'vitest';

import { CoordinateBiomeMap, SeededBiomeMap } from '../biomeMap.js';
import { createWorldGenerationIdentity } from '../worldGenerationIdentity.js';

describe('biome palette caching', () => {
  it('returns the same palette object for repeated createPalette calls', () => {
    const map = new SeededBiomeMap(createWorldGenerationIdentity());
    expect(map.createPalette('3,4,0')).toBe(map.createPalette('3,4,0'));
    expect(map.createPalette('30,40,1')).toBe(map.createPalette('30,40,1'));
    expect(map.createPalette('0,-1,0')).toBe(map.createPalette('0,-1,0'));
  });

  it('matches palette values across instances with the same identity', () => {
    const identity = createWorldGenerationIdentity();
    const first = new SeededBiomeMap(identity);
    const second = new SeededBiomeMap(identity);
    for (const roomId of ['0,0,0', '3,4,0', '30,40,1', '12,-8,2']) {
      expect(first.createPalette(roomId)).toEqual(second.createPalette(roomId));
    }
  });

  it('caches CoordinateBiomeMap palettes by room id', () => {
    const map = new CoordinateBiomeMap();
    expect(map.createPalette('1,2,0')).toBe(map.createPalette('1,2,0'));
  });
});
