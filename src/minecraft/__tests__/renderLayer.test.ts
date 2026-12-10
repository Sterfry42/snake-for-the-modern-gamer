import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MinecraftRenderLayer } from '../renderLayer.js';
import { ChunkManager } from '../chunk.js';
import type SnakeScene from '../../scenes/snakeScene.js';

/**
 * Regression cover for the buried Minecraft block grid.
 *
 * The wise old snake can see every block from up here — these tests make sure
 * nobody buries the view again.
 */

interface FakeGraphics {
  depth: number;
  setDepth(depth: number): FakeGraphics;
  setBlendMode(mode: number): FakeGraphics;
}

// Matches SnakeScene.create(): `this.graphics.setDepth(10)`. SnakeRenderer
// paints the opaque room floor at `graphics.depth - 0.01` (9.99) and the walls
// at `wallGraphics.depth - 0.01` (14.99, wallGraphics sits at 15).
const SCENE_GRAPHICS_DEPTH = 10;
const FLOOR_DEPTH = SCENE_GRAPHICS_DEPTH - 0.01;
const WALLS_DEPTH = 14.99;
// Snake and other gameplay sprites start at 18 and climb from there.
const GAMEPLAY_DEPTH = 18;

const createdGraphics: FakeGraphics[] = [];

function createFakeGraphics(): FakeGraphics {
  const g: FakeGraphics = {
    depth: 0,
    setDepth(depth) {
      g.depth = depth;
      return g;
    },
    setBlendMode() {
      return g;
    },
  };
  createdGraphics.push(g);
  return g;
}

function createScene(): SnakeScene {
  return {
    grid: { cell: 24, cols: 16, rows: 16 },
    graphics: { depth: SCENE_GRAPHICS_DEPTH },
    add: { graphics: () => createFakeGraphics() },
  } as unknown as SnakeScene;
}

describe('Minecraft render layer depth', () => {
  const globalWithPhaser = globalThis as { Phaser?: unknown };
  const originalPhaser = globalWithPhaser.Phaser;

  beforeAll(() => {
    // renderLayer.ts reads the ambient `Phaser` global for its blend-mode
    // constants. Vitest runs in a bare node environment where that global does
    // not exist, so stand in just enough of it for the constructor.
    globalWithPhaser.Phaser = { BlendModes: { NORMAL: 0, ADD: 1 } };
  });

  afterAll(() => {
    globalWithPhaser.Phaser = originalPhaser;
  });

  it('draws the block grid above the opaque room floor', () => {
    createdGraphics.length = 0;
    new MinecraftRenderLayer(createScene(), new ChunkManager());

    const [block, hover] = createdGraphics;

    // The original bug: blocks rendered at depth 3, completely hidden under the
    // floor RenderTexture at 9.99.
    expect(block.depth).toBeGreaterThan(FLOOR_DEPTH);
    // The hover outline must sit on top of the block fills to be visible.
    expect(hover.depth).toBeGreaterThan(block.depth);
  });

  it('keeps the block grid below the walls and gameplay sprites', () => {
    createdGraphics.length = 0;
    new MinecraftRenderLayer(createScene(), new ChunkManager());

    const [block, hover] = createdGraphics;

    expect(block.depth).toBeLessThan(WALLS_DEPTH);
    expect(hover.depth).toBeLessThan(WALLS_DEPTH);
    // Above the floor but well below the snake (18+) and every interactable.
    expect(block.depth).toBeLessThan(GAMEPLAY_DEPTH);
    expect(hover.depth).toBeLessThan(GAMEPLAY_DEPTH);
  });
});
