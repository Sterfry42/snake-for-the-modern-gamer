import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { createRng } from '../../core/rng.js';
import { RoomGenerator } from '../roomGenerator.js';
import { placeAmbientTrees } from '../generation/stages/vegetationOperations.js';
import { isSolidTile } from '../tiles.js';

function makeContext() {
  const generator = new RoomGenerator(
    defaultGameConfig.grid,
    defaultGameConfig.world,
    createRng('ambient-trees'),
  );
  const context = generator.createGenerationContext('32,32,0');
  context.palette.biomeId = 'verdigris-basin';
  return context;
}

describe('ambient trees', () => {
  it('uses a single solid trunk and walkable canopy with deterministic placement', () => {
    const a = makeContext();
    const b = makeContext();
    placeAmbientTrees(a);
    placeAmbientTrees(b);
    expect(a.vegetation.length).toBeGreaterThan(0);
    expect(a.vegetation.length).toBeLessThanOrEqual(3);
    expect(a.vegetation).toEqual(b.vegetation);
    for (const tree of a.vegetation) {
      expect(tree.ambientTree).toBe(true);
      expect(isSolidTile(a.layout[tree.y][tree.x])).toBe(true);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          expect(a.layout[tree.y + dy][tree.x + dx]).toBe('.');
        }
      }
    }
  });

  it('does not place trees in forest or on reserved ground', () => {
    const forest = makeContext();
    forest.palette.biomeId = 'elderwood-maze';
    placeAmbientTrees(forest);
    expect(forest.vegetation).toEqual([]);
    const road = makeContext();
    road.protectedCells = new Set(road.layout.flatMap((row, y) => row.map((_, x) => `${x},${y}`)));
    placeAmbientTrees(road);
    expect(road.vegetation).toEqual([]);
  });
});
