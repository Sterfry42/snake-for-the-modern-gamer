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
      expect([3, 5, 7]).toContain(tree.canopySize);
      const radius = ((tree.canopySize ?? 3) - 1) / 2;
      for (let dy = -radius; dy <= radius; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          expect(a.layout[tree.y + dy][tree.x + dx]).toBe('.');
        }
      }
    }
  });

  it('varies canopy footprints and avoids the dense forest biome', () => {
    const sizes = new Set<number>();
    for (let x = 30; x < 55; x += 1) {
      const context = makeContext();
      context.roomId = `${x},32,0`;
      placeAmbientTrees(context);
      for (const tree of context.vegetation) sizes.add(tree.canopySize ?? 3);
    }
    expect(sizes).toEqual(new Set([3, 5, 7]));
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
