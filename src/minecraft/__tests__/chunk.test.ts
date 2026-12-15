import { describe, it, expect } from 'vitest';
import { ChunkManager, chunkSeed, generateChunk } from '../chunk.js';
import { MAX_WORLD_CHUNKS } from '../config.js';

describe('Chunk Manager', () => {
  it('merges block save entries sharing a chunk and preserves them through exploration', () => {
    const manager = new ChunkManager();
    manager.deserialize([
      { roomId: 'saved-room', chunkX: 0, chunkY: 0, blocks: [{ x: 1, y: 1, blockType: 'stone' }] },
      {
        roomId: 'saved-room',
        chunkX: 0,
        chunkY: 0,
        blocks: [{ x: 2, y: 1, blockType: 'diamond_ore' }],
      },
    ]);
    for (let index = 0; index < MAX_WORLD_CHUNKS + 2; index++)
      manager.loadChunk('other-room', index, 0);
    expect(manager.getBlock('saved-room', 0, 0, 1, 1)).toBe('stone');
    expect(manager.getBlock('saved-room', 0, 0, 2, 1)).toBe('diamond_ore');
  });
  it('loads only intersecting viewport chunks, including negative coordinates', () => {
    const manager = new ChunkManager();
    const blocks = manager.getBlocksInBounds('room', -3, -2, 17, 2);
    expect(blocks).toHaveLength(80);
    expect(manager.size).toBe(6);
    expect(blocks.every(({ x, y }) => x >= -3 && x < 17 && y >= -2 && y < 2)).toBe(true);
    manager.removeBlock('room', -1, -1, 15, 15);
    expect(manager.getBlocksInBounds('room', -1, -1, 0, 0)).toEqual([]);
  });

  it('applies unloaded mining and does not dirty a no-op edit', () => {
    const manager = new ChunkManager();
    manager.removeBlock('room', 2, -1, 5, 6);
    expect(manager.getBlock('room', 2, -1, 5, 6)).toBeUndefined();
    expect(manager.serialize()[0]?.removed).toEqual([{ x: 37, y: -10 }]);
    const original = manager.getBlock('clean', 0, 0, 0, 0)!;
    manager.setBlock('clean', 0, 0, 0, 0, original);
    expect(manager.getDirtyChunks('clean')).toEqual([]);
  });

  it('should generate chunks deterministically', () => {
    const seed1 = chunkSeed('test-room', 0, 0);
    const seed2 = chunkSeed('test-room', 0, 0);
    expect(seed1).toBe(seed2);

    const seed3 = chunkSeed('test-room', 0, 1);
    expect(seed1).not.toBe(seed3);
  });

  it('should generate blocks for a chunk', () => {
    const blocks = generateChunk('test-room', 0, 0);
    expect(blocks.size).toBe(256); // 16x16

    // All values should be valid block types
    for (const [, value] of blocks) {
      expect(value).toBeDefined();
      expect(typeof value).toBe('string');
      expect(value).not.toBe('');
    }
  });

  it('should load and return chunks', () => {
    const manager = new ChunkManager();
    const blocks = manager.loadChunk('room1', 0, 0);
    expect(blocks.size).toBe(256);

    const blocks2 = manager.loadChunk('room1', 0, 0);
    expect(blocks === blocks2).toBe(true); // Same reference

    manager.destroy();
  });

  it('should allow setting and getting blocks', () => {
    const manager = new ChunkManager();
    manager.loadChunk('room1', 0, 0);
    manager.setBlock('room1', 0, 0, 8, 8, 'stone');

    const block = manager.getBlock('room1', 0, 0, 8, 8);
    expect(block).toBe('stone');

    manager.destroy();
  });

  it('should allow removing blocks', () => {
    const manager = new ChunkManager();
    manager.loadChunk('room1', 0, 0);
    manager.setBlock('room1', 0, 0, 5, 5, 'cobblestone');

    manager.removeBlock('room1', 0, 0, 5, 5);
    const block = manager.getBlock('room1', 0, 0, 5, 5);
    expect(block).toBeUndefined();

    manager.destroy();
  });

  it('should mark chunks as dirty when modified', () => {
    const manager = new ChunkManager();
    manager.loadChunk('room1', 0, 0);
    manager.setBlock('room1', 0, 0, 0, 0, 'dirt');

    const dirty = manager.getDirtyChunks('room1');
    expect(dirty).toHaveLength(1);
    expect(dirty[0]!.chunkX).toBe(0);
    expect(dirty[0]!.chunkY).toBe(0);

    manager.destroy();
  });

  it('reports dirty chunks across all edited rooms', () => {
    const manager = new ChunkManager();

    manager.setBlock('room1', 0, 0, 0, 0, 'dirt');
    manager.setBlock('room2', 1, 0, 0, 0, 'stone');

    expect(manager.getDirtyChunks()).toEqual(
      expect.arrayContaining([
        { roomId: 'room1', chunkX: 0, chunkY: 0 },
        { roomId: 'room2', chunkX: 1, chunkY: 0 },
      ]),
    );
    expect(manager.getDirtyChunks('room1')).toEqual([{ roomId: 'room1', chunkX: 0, chunkY: 0 }]);

    manager.destroy();
  });

  it('does not evict dirty chunks under cache pressure', () => {
    const manager = new ChunkManager();

    manager.setBlock('edited-room', 0, 0, 0, 0, 'diamond_ore');
    for (let index = 0; index < MAX_WORLD_CHUNKS + 2; index += 1) {
      manager.loadChunk('clean-room', index, 0);
    }

    expect(manager.getBlock('edited-room', 0, 0, 0, 0)).toBe('diamond_ore');

    manager.destroy();
  });

  it('should serialize and deserialize chunks', () => {
    const manager = new ChunkManager();
    manager.loadChunk('room1', 0, 0);
    manager.setBlock('room1', 0, 0, 10, 10, 'stone');

    const serialized = manager.serialize();
    expect(serialized.length).toBeGreaterThan(0);

    const manager2 = new ChunkManager();
    manager2.deserialize(serialized);

    const block = manager2.getBlock('room1', 0, 0, 10, 10);
    expect(block).toBe('stone');

    manager.destroy();
    manager2.destroy();
  });

  it('should not crash with out-of-bounds setBlock', () => {
    const manager = new ChunkManager();
    manager.loadChunk('room1', 0, 0);

    // Should not throw
    manager.setBlock('room1', 0, 0, 20, 20, 'dirt');

    manager.destroy();
  });

  it('serializes only player-made deltas, not generated terrain', () => {
    const manager = new ChunkManager();
    manager.loadChunk('room1', 0, 0); // clean chunk: pure generated terrain
    manager.setBlock('room1', 0, 0, 3, 4, 'torch');

    const serialized = manager.serialize();
    expect(serialized).toHaveLength(1);
    expect(serialized[0]!.blocks).toEqual([{ x: 3, y: 4, blockType: 'torch' }]);
    expect(serialized[0]!.removed).toEqual([]);

    manager.destroy();
  });

  it('keeps mined cells mined across serialize/deserialize', () => {
    const manager = new ChunkManager();
    manager.loadChunk('room1', 0, 0);
    manager.removeBlock('room1', 0, 0, 6, 6);
    expect(manager.getBlock('room1', 0, 0, 6, 6)).toBeUndefined();

    const serialized = manager.serialize();
    expect(serialized[0]!.removed).toEqual([{ x: 6, y: 6 }]);

    const manager2 = new ChunkManager();
    manager2.deserialize(serialized);
    expect(manager2.getBlock('room1', 0, 0, 6, 6)).toBeUndefined();
    // Neighbors keep regenerated terrain — a sparse save must not leave holes.
    expect(manager2.getBlock('room1', 0, 0, 7, 6)).toBe(generateChunk('room1', 0, 0).get('7,6'));

    manager.destroy();
    manager2.destroy();
  });

  it('lifts the tombstone when a mined cell is re-placed', () => {
    const manager = new ChunkManager();
    manager.loadChunk('room1', 0, 0);
    manager.removeBlock('room1', 0, 0, 6, 6);
    manager.setBlock('room1', 0, 0, 6, 6, 'planks');

    const serialized = manager.serialize();
    expect(serialized[0]!.removed).toEqual([]);
    expect(serialized[0]!.blocks).toEqual([{ x: 6, y: 6, blockType: 'planks' }]);

    manager.destroy();
  });

  it('does not tombstone cells that already held no block', () => {
    const manager = new ChunkManager();
    manager.loadChunk('room1', 0, 0);
    manager.removeBlock('room1', 0, 0, 6, 6);
    manager.removeBlock('room1', 0, 0, 6, 6); // already empty — no phantom

    const serialized = manager.serialize();
    expect(serialized[0]!.removed).toEqual([{ x: 6, y: 6 }]);

    manager.destroy();
  });
});

describe('ChunkManager.onChunkGenerated', () => {
  it('fires once per freshly generated chunk with the generated terrain', () => {
    const manager = new ChunkManager();
    const generated: Array<Map<string, string>> = [];
    manager.onChunkGenerated = (_roomId, _chunkX, _chunkY, blocks) => {
      generated.push(blocks);
    };

    manager.loadChunk('0,0', 1, 2);
    expect(generated).toHaveLength(1);
    expect(generated[0]).toEqual(generateChunk('0,0', 1, 2));

    // A cached chunk is not regenerated, so the hook does not fire again.
    manager.loadChunk('0,0', 1, 2);
    expect(generated).toHaveLength(1);
  });

  it('fires when deserialize regenerates terrain for a saved chunk', () => {
    const manager = new ChunkManager();
    const seen: string[] = [];
    manager.onChunkGenerated = (roomId, chunkX, chunkY) => {
      seen.push(`${roomId}:${chunkX},${chunkY}`);
    };

    manager.deserialize([
      {
        roomId: 'saved-room',
        chunkX: 0,
        chunkY: 0,
        blocks: [{ x: 1, y: 1, blockType: 'stone' }],
      },
    ]);

    expect(seen).toEqual(['saved-room:0,0']);
  });

  it('fires when setBlock regenerates a chunk that was never loaded', () => {
    const manager = new ChunkManager();
    const seen: string[] = [];
    manager.onChunkGenerated = (roomId, chunkX, chunkY) => {
      seen.push(`${roomId}:${chunkX},${chunkY}`);
    };

    manager.setBlock('fresh-room', 2, 3, 0, 0, 'stone');

    expect(seen).toEqual(['fresh-room:2,3']);
  });
});

describe('Chunk Seed', () => {
  it('should produce unique seeds for different chunks', () => {
    expect(chunkSeed('room', 0, 0)).not.toBe(chunkSeed('room', 1, 0));
    expect(chunkSeed('room', 0, 0)).not.toBe(chunkSeed('room', 0, 1));
  });

  it('should produce different seeds for different rooms', () => {
    expect(chunkSeed('room1', 0, 0)).not.toBe(chunkSeed('room2', 0, 0));
  });
});
