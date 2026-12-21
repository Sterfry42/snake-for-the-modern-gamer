import { describe, it, expect } from 'vitest';
import { SubwayStructureResolver } from '../generation/subwayResolver.js';
import { createWorldGenerationIdentity } from '../generation/worldGenerationIdentity.js';
import { tileHasTag } from '../tiles.js';
import type { GridConfig } from '../../config/gameConfig.js';

const grid: GridConfig = { cols: 20, rows: 15, cell: 32 };

describe('subway', () => {
  it('S tile is walkable and interactable', () => {
    expect(tileHasTag('S', 'safe')).toBe(true);
    expect(tileHasTag('S', 'interactable')).toBe(true);
    expect(tileHasTag('S', 'solid')).toBe(false);
  });

  it('resolver only uses registered road rooms and stays on surface', () => {
    const resolver = new SubwayStructureResolver(createWorldGenerationIdentity(), grid);
    resolver.registerRoadRoom('0,0,0');
    resolver.registerRoadRoom('5,0,0');
    resolver.computePlacements();
    const placement = resolver.getStationPlacement('0,0,0');
    if (placement) {
      expect(placement.id.startsWith('subway-region:')).toBe(true);
      expect(resolver.getDestinations('0,0,0').every((d) => d.roomId.endsWith(',0'))).toBe(true);
    }
    expect(resolver.getStationPlacement('9,9,0')).toBeNull();
    expect(resolver.hasRoadRoom('0,0,0')).toBe(true);
    expect(resolver.hasRoadRoom('1,1,1')).toBe(false);
  });

  it('subway destinations are road rooms only when destinations exist', () => {
    const resolver = new SubwayStructureResolver(createWorldGenerationIdentity(), grid);
    for (const id of ['0,0,0', '3,0,0', '6,0,0']) resolver.registerRoadRoom(id);
    resolver.computePlacements();
    const placement = resolver.getStationPlacement('0,0,0');
    if (placement) {
      const destinations = resolver.getDestinations('0,0,0');
      expect(destinations.length).toBeGreaterThan(0);
      expect(destinations.every((d) => d.roomId.endsWith(',0'))).toBe(true);
    }
  });
});
