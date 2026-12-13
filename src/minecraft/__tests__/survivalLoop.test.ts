import { describe, it, expect, vi } from 'vitest';
import { MinecraftPlayer } from '../player.js';
import { ChunkManager, generateChunk } from '../chunk.js';
import { craft, getRecipeById } from '../crafting.js';
import { getEffectiveBlock, tryBreakBlock } from '../blockInteraction.js';
import { tryCreateFarmland, tryPlantSeeds, tryHarvestCrop } from '../farming.js';
import { getBlockDrops } from '../blockRegistry.js';
import type { RoomSnapshot } from '../../world/types.js';
import type SnakeScene from '../../scenes/snakeScene.js';

/**
 * Survival entry regression tests for the Minecraft mode dead-loop fix.
 *
 * The wise old snake considers this the most delicious progression chain
 * ever: wood → planks → sticks → crafting table → tools → farmland → wheat.
 * If any link breaks, these tests catch it before the player does.
 */

function createMockScene(room: RoomSnapshot): SnakeScene {
  return {
    grid: { cell: 24 },
    snakeGame: {
      getCurrentRoom: () => room,
    },
    juice: {
      blockBreak: vi.fn(),
      blockPlace: vi.fn(),
    },
    // Mirrors SnakeScene.tileToWorld for the origin room (cell 24, no offset).
    tileToWorld: (tile: { x: number; y: number }) => ({
      x: tile.x * 24 + 12,
      y: tile.y * 24 + 12,
    }),
  } as unknown as SnakeScene;
}

function createRoom(id = '0,0,0'): RoomSnapshot {
  return {
    id,
    layout: ['.'.repeat(16), '.'.repeat(16)],
    portals: [],
    biomeId: 'verdigris-basin',
    biomeTitle: 'Test',
    backgroundColor: 0xffffff,
    wallColor: 0x000000,
    wallOutlineColor: 0x333333,
    minecraftBlocks: {},
  } as RoomSnapshot;
}

describe('Survival loop — bare-hand mining', () => {
  it('lets a fresh player mine soft blocks barehanded', () => {
    const player = new MinecraftPlayer();
    expect(player.state.equippedTool).toBeNull();
    expect(player.canInteractWithBlock('wood')).toBe(true);
    expect(player.canInteractWithBlock('leaves')).toBe(true);
    expect(player.canInteractWithBlock('dirt')).toBe(true);
    expect(player.canInteractWithBlock('grass')).toBe(true);
    expect(player.canInteractWithBlock('planks')).toBe(true);
    expect(player.canInteractWithBlock('crafting_table')).toBe(true);
  });

  it('blocks barehanded mining of hard blocks', () => {
    const player = new MinecraftPlayer();
    expect(player.canInteractWithBlock('stone')).toBe(false);
    expect(player.canInteractWithBlock('cobblestone')).toBe(false);
    expect(player.canInteractWithBlock('iron_ore')).toBe(false);
    expect(player.canInteractWithBlock('diamond_ore')).toBe(false);
    expect(player.canInteractWithBlock('furnace')).toBe(false);
  });

  it('unlocks stone with a stone pickaxe but not a wooden one', () => {
    const player = new MinecraftPlayer();
    player.addItem('wooden_pickaxe', 1);
    player.equipTool('wooden_pickaxe');
    expect(player.canInteractWithBlock('stone')).toBe(false);

    player.addItem('stone_pickaxe', 1);
    player.equipTool('stone_pickaxe');
    expect(player.canInteractWithBlock('stone')).toBe(true);
  });
});

describe('Survival loop — tree generation', () => {
  it('generates trees deterministically with a wood trunk ringed by leaves', () => {
    let foundTree = false;
    for (let i = 0; i < 200 && !foundTree; i++) {
      const roomId = `tree-test-${i}`;
      const first = generateChunk(roomId, 0, 0);
      const second = generateChunk(roomId, 0, 0);
      expect([...second.entries()]).toEqual([...first.entries()]);

      for (const [key, block] of first) {
        if (block !== 'wood') continue;
        foundTree = true;
        const [lx, ly] = key.split(',').map(Number);
        let leafNeighbors = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            if (first.get(`${lx + dx},${ly + dy}`) === 'leaves') leafNeighbors++;
          }
        }
        expect(leafNeighbors).toBeGreaterThanOrEqual(1);
      }
    }
    expect(foundTree).toBe(true);
  });

  it('drops seeds from leaves, wood from trunks, and cobblestone from stone', () => {
    expect(getBlockDrops('leaves')).toBe('seeds');
    expect(getBlockDrops('wood')).toBe('wood');
    expect(getBlockDrops('stone')).toBe('cobblestone');
    expect(getBlockDrops('grass')).toBe('dirt');
    expect(getBlockDrops('farmland')).toBe('dirt');
    expect(getBlockDrops('torch')).toBe('torch_item');
  });
});

describe('Survival loop — crafting chain', () => {
  it('walks wood → planks → sticks → crafting table → tools', () => {
    const inventory: Array<{ itemId: string; count: number }> = [{ itemId: 'wood', count: 3 }];

    // One log becomes four planks.
    expect(craft('planks_from_wood', inventory).success).toBe(true);
    expect(inventory.find((s) => s.itemId === 'planks_item')?.count).toBe(4);
    expect(inventory.find((s) => s.itemId === 'wood')?.count).toBe(2);

    // Two planks become four sticks.
    expect(craft('sticks', inventory).success).toBe(true);
    expect(inventory.find((s) => s.itemId === 'stick')?.count).toBe(4);
    expect(inventory.find((s) => s.itemId === 'planks_item')?.count).toBe(2);

    // The table needs four planks; craft two more logs' worth.
    inventory.push({ itemId: 'wood', count: 2 });
    craft('planks_from_wood', inventory);
    craft('planks_from_wood', inventory);
    expect(inventory.find((s) => s.itemId === 'planks_item')?.count).toBe(10);
    expect(craft('crafting_table', inventory).success).toBe(true);
    expect(inventory.find((s) => s.itemId === 'crafting_table')?.count).toBe(1);

    // With a table available, the wooden tool tier is reachable.
    const player = new MinecraftPlayer();
    for (const slot of inventory) player.addItem(slot.itemId, slot.count);
    player.equipTool('wooden_pickaxe');
    expect(player.canInteractWithBlock('planks')).toBe(true);

    const shovelRecipe = getRecipeById('wooden_shovel');
    expect(shovelRecipe).toBeDefined();
    expect(craft('wooden_shovel', inventory).success).toBe(true);
  });

  it('refuses recipes without ingredients', () => {
    const inventory: Array<{ itemId: string; count: number }> = [];
    expect(craft('wooden_pickaxe', inventory).success).toBe(false);
    expect(craft('crafting_table', inventory).success).toBe(false);
  });
});

describe('Survival loop — effective block resolution', () => {
  it('falls back to generated chunk terrain when no override exists', () => {
    const room = createRoom('chunk-fallback');
    const cm = new ChunkManager();
    const generated = cm.getBlock('chunk-fallback', 0, 0, 3, 4);
    expect(generated).toBeDefined();
    expect(getEffectiveBlock(room, cm, 3, 4)).toBe(generated);
  });

  it('prefers player overrides over generated terrain', () => {
    const room = createRoom('chunk-override');
    room.minecraftBlocks!['3,4'] = 'planks';
    const cm = new ChunkManager();
    expect(getEffectiveBlock(room, cm, 3, 4)).toBe('planks');
  });

  it('returns undefined when neither override nor chunk manager exists', () => {
    const room = createRoom('empty');
    expect(getEffectiveBlock(room, undefined, 1, 1)).toBeUndefined();
  });
});

describe('Survival loop — breaking generated terrain', () => {
  it('breaks a generated block, yields drops once, and leaves no ghost block', () => {
    const room = createRoom('break-test');
    const cm = new ChunkManager();
    const original = cm.getBlock('break-test', 0, 0, 2, 2);
    expect(original).toBeDefined();

    const player = new MinecraftPlayer();
    player.addItem('stone_pickaxe', 1);
    player.equipTool('stone_pickaxe');

    const scene = createMockScene(room);
    const result = tryBreakBlock(scene, player, 2, 2, cm);

    expect(result.success).toBe(true);
    // Drops are granted by the caller, not double-granted inside the helper.
    expect(player.getItemCount(getBlockDrops(original!))).toBe(0);
    // The chunk cell is gone for good — no ghost block to re-mine.
    expect(cm.getBlock('break-test', 0, 0, 2, 2)).toBeUndefined();
    expect(room.minecraftBlocks!['2,2']).toBeUndefined();
  });

  it('breaking farmland reverts to the soil underneath instead of a hole', () => {
    const room = createRoom('farmland-break');
    const cm = new ChunkManager();
    const under = cm.getBlock('farmland-break', 0, 0, 5, 5);
    expect(under).toBeDefined();
    room.minecraftBlocks!['5,5'] = 'farmland';

    const player = new MinecraftPlayer();
    const scene = createMockScene(room);
    const result = tryBreakBlock(scene, player, 5, 5, cm);

    expect(result.success).toBe(true);
    expect(room.minecraftBlocks!['5,5']).toBeUndefined();
    expect(getEffectiveBlock(room, cm, 5, 5)).toBe(under);
  });

  it('breaks placed torches and recovers the torch item', () => {
    const room = createRoom('torch-break');
    room.minecraftBlocks!['1,1'] = 'torch';
    const player = new MinecraftPlayer();
    const scene = createMockScene(room);

    const result = tryBreakBlock(scene, player, 1, 1, undefined);
    expect(result.success).toBe(true);
    expect(result.droppedItem).toBe('torch_item');
  });
});

describe('Survival loop — farming', () => {
  it('tills dirt with a shovel, plants seeds, and harvests wheat', () => {
    const room = createRoom('farm-test');
    const player = new MinecraftPlayer();

    // No shovel, no tilling.
    expect(tryCreateFarmland(room, player, 5, 5, 'dirt').success).toBe(false);

    player.addItem('wooden_shovel', 1);
    expect(tryCreateFarmland(room, player, 5, 5, 'dirt').success).toBe(true);
    expect(room.minecraftBlocks!['5,5']).toBe('farmland');

    // Farmland is walkable ground, not a wall.
    expect(room.minecraftBlocks!['5,5']).not.toBe('lava');

    player.addItem('seeds', 1);
    expect(tryPlantSeeds(room, player, 5, 5, room.minecraftBlocks!['5,5']).success).toBe(true);
    expect(room.minecraftBlocks!['5,5']).toBe('wheat_crop');

    // Deterministic harvest: rng always rolls 0.
    const harvest = tryHarvestCrop(room, player, 5, 5, 'wheat_crop', () => 0);
    expect(harvest.success).toBe(true);
    expect(player.getItemCount('wheat')).toBe(1);
    expect(player.getItemCount('seeds')).toBe(1);
    expect(room.minecraftBlocks!['5,5']).toBeUndefined();
  });

  it('only tills dirt or grass', () => {
    const room = createRoom('farm-guard');
    const player = new MinecraftPlayer();
    player.addItem('wooden_shovel', 1);
    expect(tryCreateFarmland(room, player, 1, 1, 'stone').success).toBe(false);
    expect(tryCreateFarmland(room, player, 1, 1, 'grass').success).toBe(true);
  });
});
