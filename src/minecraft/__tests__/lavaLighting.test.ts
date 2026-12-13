import { describe, it, expect } from 'vitest';
import { MinecraftFeature } from '../MinecraftFeature.js';
import { LightingSystem } from '../lighting.js';
import { ChunkManager, generateChunk } from '../chunk.js';
import { CHUNK_SIZE, LIGHT_LEVEL_LAVA } from '../config.js';

/**
 * Natural lava must glow: terrain lava seeds the lighting system exactly the
 * way placed torches do, so lava lakes light their surroundings and keep mobs
 * off them. The wise old snake never spawns in a lava lake.
 *
 * onRegister needs a real Phaser scene, so these tests wire the same
 * ChunkManager hook → seedLavaLightForChunk → LightingSystem chain by hand;
 * the registration line itself is covered by typecheck and scene review.
 */

function primeLighting(feature: MinecraftFeature): LightingSystem {
  const lighting = new LightingSystem();
  Reflect.set(feature, 'lighting', lighting);
  return lighting;
}

/** Scan deterministic terrain for the first chunk that actually contains lava. */
function findLavaChunk(): {
  roomId: string;
  chunkX: number;
  chunkY: number;
  worldX: number;
  worldY: number;
  lavaCount: number;
} {
  for (let room = 0; room < 10; room++) {
    const roomId = `lava-room-${room}`;
    for (let cx = 0; cx < 10; cx++) {
      for (let cy = 0; cy < 10; cy++) {
        const blocks = generateChunk(roomId, cx, cy);
        for (const [key, type] of blocks) {
          if (type !== 'lava') continue;
          const comma = key.indexOf(',');
          const localX = Number(key.slice(0, comma));
          const localY = Number(key.slice(comma + 1));
          const lavaCount = [...blocks.values()].filter((t) => t === 'lava').length;
          return {
            roomId,
            chunkX: cx,
            chunkY: cy,
            worldX: cx * CHUNK_SIZE + localX,
            worldY: cy * CHUNK_SIZE + localY,
            lavaCount,
          };
        }
      }
    }
  }
  throw new Error('no lava found in 1000 scanned chunks — terrain generation changed');
}

describe('natural lava lighting', () => {
  it('seedLavaLightForChunk seeds only lava tiles, at world coordinates, as lava light', () => {
    const feature = new MinecraftFeature();
    const lighting = primeLighting(feature);
    const blocks = new Map<string, string>([
      ['3,4', 'lava'],
      ['0,0', 'lava'],
      ['5,6', 'stone'],
    ]);

    feature.seedLavaLightForChunk('0,0', 1, 2, blocks);

    expect(lighting.getLightSourceCount()).toBe(2);
    expect(lighting.getLightLevel(1 * CHUNK_SIZE + 3, 2 * CHUNK_SIZE + 4, '0,0')).toBe(
      LIGHT_LEVEL_LAVA,
    );
    expect(lighting.getLightLevel(1 * CHUNK_SIZE, 2 * CHUNK_SIZE, '0,0')).toBe(LIGHT_LEVEL_LAVA);
    // Rooms are isolated: the same tile in another room stays unlit.
    expect(lighting.getLightLevel(1 * CHUNK_SIZE + 3, 2 * CHUNK_SIZE + 4, 'elsewhere')).toBe(0);
  });

  it('generated terrain lava lights up through the chunk hook and stays spawn-safe', () => {
    const lava = findLavaChunk();
    const feature = new MinecraftFeature();
    const lighting = primeLighting(feature);
    const manager = new ChunkManager();
    manager.onChunkGenerated = (roomId, chunkX, chunkY, blocks) => {
      feature.seedLavaLightForChunk(roomId, chunkX, chunkY, blocks);
    };

    manager.loadChunk(lava.roomId, lava.chunkX, lava.chunkY);

    expect(lighting.getLightSourceCount()).toBe(lava.lavaCount);
    expect(lighting.getLightLevel(lava.worldX, lava.worldY, lava.roomId)).toBe(LIGHT_LEVEL_LAVA);
    // A tile right next to lava is bright enough that mobs cannot spawn there.
    expect(lighting.isBlockDarkened(lava.worldX + 1, lava.worldY, lava.roomId)).toBe(false);
    // Far from any light, the world is still dark.
    expect(lighting.isBlockDarkened(lava.worldX + CHUNK_SIZE * 4, lava.worldY, lava.roomId)).toBe(
      true,
    );
  });

  it('saved-world regeneration re-seeds lava through the deserialize hook', () => {
    const lava = findLavaChunk();
    const feature = new MinecraftFeature();
    const lighting = primeLighting(feature);
    const manager = new ChunkManager();
    manager.onChunkGenerated = (roomId, chunkX, chunkY, blocks) => {
      feature.seedLavaLightForChunk(roomId, chunkX, chunkY, blocks);
    };

    // Empty delta: the regenerated chunk is pure terrain, so every lava tile
    // in it must become a light source.
    manager.deserialize([
      { roomId: lava.roomId, chunkX: lava.chunkX, chunkY: lava.chunkY, blocks: [] },
    ]);

    expect(lighting.getLightSourceCount()).toBe(lava.lavaCount);
  });
});
