import { describe, expect, it } from 'vitest';
import { getBiomeDefinition, getTemperatureHazardForRoom } from '../biomes.js';

describe('biome temperature hazards', () => {
  it('activates Jade Peak cold only at or above its configured peak threshold', () => {
    const biome = getBiomeDefinition('jade-peak-province');
    expect(getTemperatureHazardForRoom(biome, '0,0,-3')).toBe('cold');
    expect(getTemperatureHazardForRoom(biome, '0,0,-2')).toBe('cold');
    expect(getTemperatureHazardForRoom(biome, '0,0,-1')).toBeNull();
  });

  it('preserves explicit biome hazards', () => {
    expect(getTemperatureHazardForRoom(getBiomeDefinition('ember-waste'), '0,0,0')).toBe('hot');
  });
});
