import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MinecraftRenderLayer } from '../renderLayer.js';
import { ChunkManager } from '../chunk.js';
import { CHUNK_SIZE } from '../config.js';
import { MinecraftPlayer } from '../player.js';
import type SnakeScene from '../../scenes/snakeScene.js';

/**
 * Regression cover for the buried Minecraft block grid.
 *
 * The wise old snake can see every block from up here — these tests make sure
 * nobody buries the view again.
 */

interface FakeGraphicsOp {
  op: 'fillStyle' | 'lineStyle' | 'fillRect' | 'strokeRect' | 'clear';
  color?: number;
  x?: number;
  y?: number;
}

interface FakeGraphics {
  depth: number;
  ops: FakeGraphicsOp[];
  setDepth(depth: number): FakeGraphics;
  setBlendMode(mode: number): FakeGraphics;
  clear(): void;
  fillStyle(color: number, alpha?: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  lineStyle(width: number, color: number, alpha?: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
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
    ops: [],
    setDepth(depth) {
      g.depth = depth;
      return g;
    },
    setBlendMode() {
      return g;
    },
    clear() {
      g.ops.push({ op: 'clear' });
    },
    fillStyle(color) {
      g.ops.push({ op: 'fillStyle', color });
    },
    fillRect(x, y) {
      g.ops.push({ op: 'fillRect', x, y });
    },
    lineStyle(_width, color) {
      g.ops.push({ op: 'lineStyle', color });
    },
    strokeRect() {
      g.ops.push({ op: 'strokeRect' });
    },
  };
  createdGraphics.push(g);
  return g;
}

// A scene rich enough for render(): a snake body, a current room, and a grid.
// Room '0,0,0' keeps parseRoomCoordinates at the origin so world tiles line up
// with the chunk math inside the render layer.
function createRenderScene(headX: number, headY: number): SnakeScene {
  return {
    grid: { cell: 24, cols: 16, rows: 16 },
    snakeGame: {
      getSnakeBody: () => [{ x: headX, y: headY }],
      getCurrentRoom: () => ({ id: '0,0,0' }),
    },
    add: { graphics: () => createFakeGraphics() },
  } as unknown as SnakeScene;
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

    const [block, hover, mobs] = createdGraphics;

    expect(block.depth).toBeLessThan(WALLS_DEPTH);
    expect(hover.depth).toBeLessThan(WALLS_DEPTH);
    // Above the floor but well below the snake (18+) and every interactable.
    expect(block.depth).toBeLessThan(GAMEPLAY_DEPTH);
    expect(hover.depth).toBeLessThan(GAMEPLAY_DEPTH);
    // Mobs stand on the ground: above the hover outline, below the walls.
    expect(mobs.depth).toBeGreaterThan(hover.depth);
    expect(mobs.depth).toBeLessThan(WALLS_DEPTH);
  });
});

describe('Minecraft render layer clean exit', () => {
  const globalWithPhaser = globalThis as { Phaser?: unknown };
  const originalPhaser = globalWithPhaser.Phaser;

  beforeAll(() => {
    globalWithPhaser.Phaser = { BlendModes: { NORMAL: 0, ADD: 1 } };
  });

  afterAll(() => {
    globalWithPhaser.Phaser = originalPhaser;
  });

  it('clear() wipes both the block grid and the hover highlight', () => {
    createdGraphics.length = 0;
    const layer = new MinecraftRenderLayer(createScene(), new ChunkManager());

    // Paint a frame so there is residue to wipe.
    layer.render(createRenderScene(0, 0));
    const [block, hover, mobs] = createdGraphics;
    expect(block.ops.length).toBeGreaterThan(0);

    block.ops.length = 0;
    hover.ops.length = 0;
    mobs.ops.length = 0;

    layer.clear();

    // A clean break: every Graphics object gets a clear() call, so no block,
    // highlight, or mob pixel is left painted over the snake room after exit.
    expect(block.ops.some((o) => o.op === 'clear')).toBe(true);
    expect(hover.ops.some((o) => o.op === 'clear')).toBe(true);
    expect(mobs.ops.some((o) => o.op === 'clear')).toBe(true);
  });
});

describe('Minecraft render layer breakability hover', () => {
  const globalWithPhaser = globalThis as { Phaser?: unknown };
  const originalPhaser = globalWithPhaser.Phaser;

  // Hover outline hues, mirrored from renderLayer.ts. Green means "swing now",
  // amber means "come back with a better tool", red means "never mineable".
  const BREAKABLE = 0x33ff66;
  const TOO_HARD = 0xffb020;
  const UNBREAKABLE = 0xff4444;

  beforeAll(() => {
    globalWithPhaser.Phaser = { BlendModes: { NORMAL: 0, ADD: 1 } };
  });

  afterAll(() => {
    globalWithPhaser.Phaser = originalPhaser;
  });

  // Build a layer over a chunk with one known block per world tile column and
  // return the hover outline color for a given tile.
  function hoverColorFor(
    tiles: Array<{ x: number; y: number; type: string }>,
    hoverX: number,
    hoverY: number,
    player: MinecraftPlayer | null,
    creativeMode: boolean,
  ): number | undefined {
    createdGraphics.length = 0;
    const chunkManager = new ChunkManager();
    for (const t of tiles) {
      const chunkX = Math.floor(t.x / CHUNK_SIZE);
      const chunkY = Math.floor(t.y / CHUNK_SIZE);
      chunkManager.setBlock(
        '0,0,0',
        chunkX,
        chunkY,
        t.x - chunkX * CHUNK_SIZE,
        t.y - chunkY * CHUNK_SIZE,
        t.type,
      );
    }
    const scene = createRenderScene(0, 0);
    const layer = new MinecraftRenderLayer(scene, chunkManager);
    layer.setHoveredBlock(hoverX, hoverY);
    layer.render(scene, { player, creativeMode });

    // createdGraphics[1] is the highlight layer; its first fillStyle is the
    // hover tint chosen from the block's breakability.
    const highlight = createdGraphics[1]!;
    return highlight.ops.find((o) => o.op === 'fillStyle' && o.color !== undefined)?.color;
  }

  it('paints a soft block green when bare hands can mine it', () => {
    const color = hoverColorFor([{ x: 0, y: 0, type: 'dirt' }], 0, 0, new MinecraftPlayer(), false);
    expect(color).toBe(BREAKABLE);
  });

  it('paints a hard block amber when the tool in hand is too soft', () => {
    const color = hoverColorFor(
      [{ x: 0, y: 0, type: 'stone' }],
      0,
      0,
      new MinecraftPlayer(),
      false,
    );
    expect(color).toBe(TOO_HARD);
  });

  it('paints a hard block green once the right pickaxe is equipped', () => {
    const player = new MinecraftPlayer();
    player.state.equippedTool = 'stone_pickaxe';
    const color = hoverColorFor([{ x: 0, y: 0, type: 'stone' }], 0, 0, player, false);
    expect(color).toBe(BREAKABLE);
  });

  it('paints a non-solid block red because it can never be broken', () => {
    const color = hoverColorFor(
      [{ x: 0, y: 0, type: 'water' }],
      0,
      0,
      new MinecraftPlayer(),
      false,
    );
    expect(color).toBe(UNBREAKABLE);
  });

  it('paints every solid block green in creative mode', () => {
    const color = hoverColorFor([{ x: 0, y: 0, type: 'stone' }], 0, 0, new MinecraftPlayer(), true);
    expect(color).toBe(BREAKABLE);
  });
});

describe('Minecraft render layer world coordinates', () => {
  const globalWithPhaser = globalThis as { Phaser?: unknown };
  const originalPhaser = globalWithPhaser.Phaser;

  beforeAll(() => {
    globalWithPhaser.Phaser = { BlendModes: { NORMAL: 0, ADD: 1 } };
  });

  afterAll(() => {
    globalWithPhaser.Phaser = originalPhaser;
  });

  // A scene pinned to an offset room: the head sits at world tile (headX,
  // headY) inside room `roomId`.
  function createOffsetScene(headX: number, headY: number, roomId: string): SnakeScene {
    return {
      grid: { cell: 24, cols: 16, rows: 16 },
      snakeGame: {
        getSnakeBody: () => [{ x: headX, y: headY }],
        getCurrentRoom: () => ({ id: roomId }),
      },
      add: { graphics: () => createFakeGraphics() },
    } as unknown as SnakeScene;
  }

  it('draws blocks at room-local positions in offset rooms', () => {
    createdGraphics.length = 0;
    const chunkManager = new ChunkManager();
    // Room '2,3,0' on a 16×16 grid owns world tiles x ∈ [32, 48), y ∈ [48, 64).
    // World tile (37, 54) is room-local (5, 6).
    chunkManager.setBlock('2,3,0', 2, 3, 5, 6, 'stone');
    const scene = createOffsetScene(37, 54, '2,3,0');
    const layer = new MinecraftRenderLayer(scene, chunkManager);
    layer.render(scene, { player: null, creativeMode: false });

    const blocks = createdGraphics[0]!;
    // Screen position: local (5, 6) → (120, 144); the block fill is inset 1px.
    // Before the offset fix this drew at (888, 1296) — a whole room off-screen.
    expect(blocks.ops.some((o) => o.op === 'fillRect' && o.x === 121 && o.y === 145)).toBe(true);
  });

  it('skips fill calls for blocks outside the viewport', () => {
    createdGraphics.length = 0;
    const chunkManager = new ChunkManager();
    // A 16×16 viewport needs exactly one chunk even at its far edge.
    const scene = createRenderScene(15, 15);
    const layer = new MinecraftRenderLayer(scene, chunkManager);
    layer.render(scene, { player: null, creativeMode: false });

    expect(chunkManager.size).toBe(1);
    const rects = createdGraphics[0]!.ops.filter((o) => o.op === 'fillRect');
    expect(rects.length).toBeGreaterThan(0);
    expect(rects.every((o) => (o.x ?? 0) >= 0 && (o.y ?? 0) >= 0)).toBe(true);
    expect(rects.every((o) => (o.x ?? 0) < 16 * 24 && (o.y ?? 0) < 16 * 24)).toBe(true);
  });

  it('keeps static terrain graphics until a block changes or the room changes', () => {
    createdGraphics.length = 0;
    const chunks = new ChunkManager();
    const scene = createRenderScene(0, 0);
    const layer = new MinecraftRenderLayer(scene, chunks);
    layer.render(scene);
    const terrain = createdGraphics[0]!;
    terrain.ops.length = 0;
    layer.setHoveredBlock(2, 2);
    layer.render(scene);
    expect(terrain.ops).toEqual([]);
    expect(createdGraphics[1]!.ops.some((op) => op.op === 'strokeRect')).toBe(true);
    chunks.removeBlock('0,0,0', 0, 0, 2, 2);
    layer.render(scene);
    expect(terrain.ops.some((op) => op.op === 'clear')).toBe(true);
    terrain.ops.length = 0;
    layer.render(createOffsetScene(-1, -1, '-1,-1,0'));
    expect(terrain.ops.some((op) => op.op === 'clear')).toBe(true);
    terrain.ops.length = 0;
    layer.clear();
    terrain.ops.length = 0;
    layer.render(scene);
    expect(terrain.ops.some((op) => op.op === 'fillRect')).toBe(true);
  });

  it('distinguishes a valid negative hover tile from clearing the highlight', () => {
    createdGraphics.length = 0;
    const chunks = new ChunkManager();
    const scene = createOffsetScene(-1, -1, '-1,-1,0');
    const layer = new MinecraftRenderLayer(scene, chunks);
    layer.setHoveredBlock(-1, -1);
    layer.render(scene);
    const hover = createdGraphics[1]!;
    expect(hover.ops.some((op) => op.op === 'strokeRect')).toBe(true);
    hover.ops.length = 0;
    layer.clearHoveredBlock();
    layer.render(scene);
    expect(hover.ops.some((op) => op.op === 'strokeRect')).toBe(false);
  });

  it('draws mobs over the terrain in room-local space', () => {
    createdGraphics.length = 0;
    const chunkManager = new ChunkManager();
    const scene = createRenderScene(0, 0);
    const layer = new MinecraftRenderLayer(scene, chunkManager);
    layer.render(scene, {
      player: null,
      creativeMode: false,
      mobs: [
        {
          id: 'mob_1',
          type: 'zombie',
          x: 3,
          y: 4,
          roomId: '0,0,0',
          health: 10,
          maxHealth: 20,
          ai: 'hostile',
          lastMoveTick: 0,
          lastAttackTick: 0,
        },
      ],
    });

    // createdGraphics: [blocks, hover, mobs]. The zombie body draws in its
    // MOB_DEFINITIONS color at room-local (3, 4) → (72, 96), inset 2px.
    const mobLayer = createdGraphics[2]!;
    expect(mobLayer.ops.some((o) => o.op === 'fillStyle' && o.color === 0x2d5a1e)).toBe(true);
    expect(mobLayer.ops.some((o) => o.op === 'fillRect' && o.x === 74 && o.y === 98)).toBe(true);
    // Half health is not above the 50% line, so the health bar paints red.
    expect(mobLayer.ops.some((o) => o.op === 'fillStyle' && o.color === 0xff6b6b)).toBe(true);
  });
});
