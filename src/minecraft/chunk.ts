import type { BlockData, ChunkKey, ChunkState } from './types.js';
import { CHUNK_SIZE, MAX_WORLD_CHUNKS } from './config.js';

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0;
  }
  return Math.abs(hash);
}

function generateNoise(x: number, y: number, seed: number): number {
  const hash = hashString(`${x * 374761393 + y * 668265263 + seed}`);
  return (hash & 0xffff) / 65535;
}

function smoothNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;

  const v00 = generateNoise(ix, iy, seed);
  const v10 = generateNoise(ix + 1, iy, seed);
  const v01 = generateNoise(ix, iy + 1, seed);
  const v11 = generateNoise(ix + 1, iy + 1, seed);

  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  return v00 * (1 - sx) * (1 - sy) + v10 * sx * (1 - sy) + v01 * (1 - sx) * sy + v11 * sx * sy;
}

function generateTerrainBlock(
  localX: number,
  localY: number,
  chunkX: number,
  chunkY: number,
  roomSeed: number,
): string {
  const seed = hashString(`${roomSeed}:${chunkX},${chunkY}`);
  const noise1 = smoothNoise(localX * 0.15 + chunkX * 10, localY * 0.15 + chunkY * 10, seed);
  const noise2 = smoothNoise(localX * 0.08 + chunkX * 20, localY * 0.08 + chunkY * 20, seed + 1000);

  const combined = (noise1 + noise2) / 2;

  if (combined > 0.7) {
    return 'stone';
  } else if (combined > 0.45) {
    return 'dirt';
  } else if (combined > 0.38) {
    return 'gravel';
  } else if (combined > 0.34) {
    return 'sand';
  } else if (combined > 0.3) {
    return 'coal_ore';
  } else if (combined > 0.26) {
    return 'iron_ore';
  } else if (combined > 0.22) {
    return 'diamond_ore';
  } else if (combined > 0.18) {
    return 'lava';
  } else {
    return 'grass';
  }
}

export function chunkSeed(roomId: string, chunkX: number, chunkY: number): number {
  return hashString(`${roomId}:${chunkX},${chunkY}`);
}

// Trees give survival its opening move: bare hands can fell wood, and the
// leafy ring drops seeds for the farming loop. Deterministic per chunk seed.
const TREES_PER_CHUNK = 2;

function plantTrees(blocks: Map<string, string>, seed: number): void {
  for (let tree = 0; tree < TREES_PER_CHUNK; tree++) {
    const treeHash = hashString(`${seed}:tree:${tree}`);
    const lx = 2 + (treeHash % (CHUNK_SIZE - 4));
    const ly = 2 + (Math.floor(treeHash / CHUNK_SIZE) % (CHUNK_SIZE - 4));
    const center = blocks.get(`${lx},${ly}`);
    if (center !== 'grass' && center !== 'dirt') continue;

    blocks.set(`${lx},${ly}`, 'wood');
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const key = `${lx + dx},${ly + dy}`;
        const neighbor = blocks.get(key);
        if (neighbor === 'grass' || neighbor === 'dirt') {
          blocks.set(key, 'leaves');
        }
      }
    }
  }
}

export function generateChunk(roomId: string, chunkX: number, chunkY: number): Map<string, string> {
  const seed = chunkSeed(roomId, chunkX, chunkY);
  const blocks = new Map<string, string>();

  for (let ly = 0; ly < CHUNK_SIZE; ly++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const type = generateTerrainBlock(lx, ly, chunkX, chunkY, seed);
      blocks.set(`${lx},${ly}`, type);
    }
  }

  plantTrees(blocks, seed);

  return blocks;
}

export class ChunkManager {
  private chunks = new Map<string, ChunkState>();
  private accessCounter = 0;
  /** Fired for every freshly generated chunk — exploration load, re-generation
   *  for a stray placement, or deserialize regeneration — so owners can seed
   *  derived world state (lighting is the current consumer) without chunk.ts
   *  knowing anything about it. The wise old snake lights every lava lake the
   *  moment it is born. */
  onChunkGenerated?: (
    roomId: string,
    chunkX: number,
    chunkY: number,
    blocks: Map<string, string>,
  ) => void;

  private toKey(key: ChunkKey): string {
    return `${key.roomId}:${key.chunkX},${key.chunkY}`;
  }

  loadChunk(roomId: string, chunkX: number, chunkY: number): Map<string, string> {
    const key = { roomId, chunkX, chunkY };
    const mapKey = this.toKey(key);

    if (!this.chunks.has(mapKey)) {
      if (this.chunks.size >= MAX_WORLD_CHUNKS) {
        this.unloadOldest();
      }

      const blocks = generateChunk(roomId, chunkX, chunkY);
      this.chunks.set(mapKey, {
        key,
        blocks,
        edits: new Map(),
        removed: new Set(),
        dirty: false,
        loaded: true,
        lastAccessed: this.nextAccessStamp(),
      });
      this.onChunkGenerated?.(roomId, chunkX, chunkY, blocks);
    }

    const state = this.chunks.get(mapKey)!;
    state.lastAccessed = this.nextAccessStamp();
    return state.blocks;
  }

  unloadChunk(roomId: string, chunkX: number, chunkY: number): void {
    const key = this.toKey({ roomId, chunkX, chunkY });
    this.chunks.delete(key);
  }

  getBlock(
    roomId: string,
    chunkX: number,
    chunkY: number,
    localX: number,
    localY: number,
  ): string | undefined {
    const blockKey = `${localX},${localY}`;
    return this.loadChunk(roomId, chunkX, chunkY).get(blockKey);
  }

  setBlock(
    roomId: string,
    chunkX: number,
    chunkY: number,
    localX: number,
    localY: number,
    blockType: string,
  ): void {
    const key = { roomId, chunkX, chunkY };
    const mapKey = this.toKey(key);
    const state = this.chunks.get(mapKey);

    const cellKey = `${localX},${localY}`;
    if (state) {
      state.blocks.set(cellKey, blockType);
      state.edits.set(cellKey, blockType);
      // Re-placing a mined cell lifts its tombstone, or the save/load round
      // trip would mine it again on the next load.
      state.removed.delete(cellKey);
      state.dirty = true;
    } else {
      this.unloadChunk(roomId, chunkX, chunkY);
      const blocks = generateChunk(roomId, chunkX, chunkY);
      blocks.set(cellKey, blockType);
      this.chunks.set(mapKey, {
        key,
        blocks,
        edits: new Map([[cellKey, blockType]]),
        removed: new Set(),
        dirty: true,
        loaded: true,
        lastAccessed: this.nextAccessStamp(),
      });
      // A chunk re-generated just to hold a placed block gets the same hook:
      // its terrain lava must light up like any freshly explored chunk.
      this.onChunkGenerated?.(roomId, chunkX, chunkY, blocks);
    }
    const nextState = this.chunks.get(mapKey);
    if (nextState) {
      nextState.lastAccessed = this.nextAccessStamp();
    }
  }

  removeBlock(
    roomId: string,
    chunkX: number,
    chunkY: number,
    localX: number,
    localY: number,
  ): void {
    const key = { roomId, chunkX, chunkY };
    const mapKey = this.toKey(key);
    const state = this.chunks.get(mapKey);

    if (state) {
      const cellKey = `${localX},${localY}`;
      // Tombstone only cells that actually held a block, so mining empty air
      // does not grow a save with phantom removals.
      if (state.blocks.delete(cellKey)) {
        state.removed.add(cellKey);
      }
      state.edits.delete(cellKey);
      state.dirty = true;
      state.lastAccessed = this.nextAccessStamp();
    }
  }

  getBlocksInRange(
    roomId: string,
    centerX: number,
    centerY: number,
    rangeChunks: number,
  ): Array<BlockData & { chunkX: number; chunkY: number }> {
    const result: Array<BlockData & { chunkX: number; chunkY: number }> = [];

    const centerChunkX = Math.floor(centerX / CHUNK_SIZE);
    const centerChunkY = Math.floor(centerY / CHUNK_SIZE);

    for (let cy = centerChunkY - rangeChunks; cy <= centerChunkY + rangeChunks; cy++) {
      for (let cx = centerChunkX - rangeChunks; cx <= centerChunkX + rangeChunks; cx++) {
        const blocks = this.loadChunk(roomId, cx, cy);
        const baseWorldX = cx * CHUNK_SIZE;
        const baseWorldY = cy * CHUNK_SIZE;

        for (const [localKey, blockType] of blocks.entries()) {
          const [lx, ly] = localKey.split(',').map(Number);
          const worldX = baseWorldX + lx;
          const worldY = baseWorldY + ly;

          const dx = worldX - centerX;
          const dy = worldY - centerY;
          if (
            Math.abs(dx) <= CHUNK_SIZE * (rangeChunks + 1) &&
            Math.abs(dy) <= CHUNK_SIZE * (rangeChunks + 1)
          ) {
            result.push({
              x: worldX,
              y: worldY,
              type: blockType,
              chunkX: cx,
              chunkY: cy,
            });
          }
        }
      }
    }

    return result;
  }

  isChunkLoaded(roomId: string, chunkX: number, chunkY: number): boolean {
    return this.chunks.has(this.toKey({ roomId, chunkX, chunkY }));
  }

  getDirtyChunks(roomId?: string): Array<{ roomId: string; chunkX: number; chunkY: number }> {
    const result: Array<{ roomId: string; chunkX: number; chunkY: number }> = [];
    for (const state of this.chunks.values()) {
      if (state.dirty && (!roomId || state.key.roomId === roomId)) {
        result.push({
          roomId: state.key.roomId,
          chunkX: state.key.chunkX,
          chunkY: state.key.chunkY,
        });
      }
    }
    return result;
  }

  markClean(chunkX: number, chunkY: number): void {
    for (const state of this.chunks.values()) {
      if (state.key.chunkX === chunkX && state.key.chunkY === chunkY) {
        state.dirty = false;
      }
    }
  }

  serialize(): Array<{
    roomId: string;
    chunkX: number;
    chunkY: number;
    blocks: Array<{ x: number; y: number; blockType: string }>;
    removed: Array<{ x: number; y: number }>;
  }> {
    const result: Array<{
      roomId: string;
      chunkX: number;
      chunkY: number;
      blocks: Array<{ x: number; y: number; blockType: string }>;
      removed: Array<{ x: number; y: number }>;
    }> = [];
    for (const state of this.chunks.values()) {
      // Only dirty chunks carry state worth saving. Clean chunks are pure
      // generated terrain and rebuild identically from (roomId, chunkX,
      // chunkY) — serializing them bloated every save with hundreds of
      // terrain cells per chunk. The wise old snake travels light.
      if (!state.dirty) continue;
      const blocks: Array<{ x: number; y: number; blockType: string }> = [];
      for (const [localKey, blockType] of state.edits.entries()) {
        const [lx, ly] = localKey.split(',').map(Number);
        blocks.push({
          x: state.key.chunkX * CHUNK_SIZE + lx,
          y: state.key.chunkY * CHUNK_SIZE + ly,
          blockType,
        });
      }
      const removed: Array<{ x: number; y: number }> = [];
      for (const localKey of state.removed) {
        const [lx, ly] = localKey.split(',').map(Number);
        removed.push({
          x: state.key.chunkX * CHUNK_SIZE + lx,
          y: state.key.chunkY * CHUNK_SIZE + ly,
        });
      }
      result.push({
        roomId: state.key.roomId,
        chunkX: state.key.chunkX,
        chunkY: state.key.chunkY,
        blocks,
        removed,
      });
    }
    return result;
  }

  deserialize(
    data: Array<{
      roomId: string;
      chunkX: number;
      chunkY: number;
      blocks: Array<{ x: number; y: number; blockType: string }>;
      removed?: Array<{ x: number; y: number }>;
    }>,
  ): void {
    for (const entry of data) {
      const firstBlock = entry.blocks[0];
      const chunkX = firstBlock ? Math.floor(firstBlock.x / CHUNK_SIZE) : entry.chunkX;
      const chunkY = firstBlock ? Math.floor(firstBlock.y / CHUNK_SIZE) : entry.chunkY;
      const key = this.toKey({ roomId: entry.roomId, chunkX, chunkY });

      const blocks = new Map<string, string>();
      for (const b of entry.blocks) {
        const lx = b.x - chunkX * CHUNK_SIZE;
        const ly = b.y - chunkY * CHUNK_SIZE;
        blocks.set(`${lx},${ly}`, b.blockType);
      }
      const removed = new Map<string, true>();
      for (const r of entry.removed ?? []) {
        const lx = r.x - chunkX * CHUNK_SIZE;
        const ly = r.y - chunkY * CHUNK_SIZE;
        removed.set(`${lx},${ly}`, true);
      }

      const existing = this.chunks.get(key);
      if (existing) {
        // Merge: multiple save entries can share a chunk, and each must add
        // to the chunk rather than replace it.
        for (const [localKey, blockType] of blocks) {
          existing.blocks.set(localKey, blockType);
          existing.edits.set(localKey, blockType);
          existing.removed.delete(localKey);
        }
        for (const localKey of removed.keys()) {
          existing.blocks.delete(localKey);
          existing.edits.delete(localKey);
          existing.removed.add(localKey);
        }
        existing.dirty = true;
      } else {
        // Generate terrain first, then apply the saved delta on top. A sparse
        // chunk would leave render and walkability holes everywhere the save
        // has no explicit entry — the terrain is deterministic, so regenerating
        // it costs nothing but time.
        const generated = generateChunk(entry.roomId, chunkX, chunkY);
        const edits = new Map<string, string>();
        for (const [localKey, blockType] of blocks) {
          generated.set(localKey, blockType);
          edits.set(localKey, blockType);
        }
        const tombstones = new Set<string>();
        for (const localKey of removed.keys()) {
          generated.delete(localKey);
          tombstones.add(localKey);
        }
        this.chunks.set(key, {
          key: { roomId: entry.roomId, chunkX, chunkY },
          blocks: generated,
          edits,
          removed: tombstones,
          dirty: true,
          loaded: true,
          lastAccessed: this.nextAccessStamp(),
        });
        // Regenerated terrain gets the same generation hook a fresh exploration
        // load would, so saved worlds light their lava exactly like new ones.
        this.onChunkGenerated?.(entry.roomId, chunkX, chunkY, generated);
      }
    }
  }

  clear(): void {
    this.chunks.clear();
  }

  destroy(): void {
    this.chunks.clear();
  }

  get size(): number {
    return this.chunks.size;
  }

  private unloadOldest(): void {
    let oldestKey: string | null = null;
    let oldestAccess = Infinity;

    for (const [key, state] of this.chunks) {
      if (state.dirty) {
        continue;
      }
      if (state.lastAccessed < oldestAccess) {
        oldestKey = key;
        oldestAccess = state.lastAccessed;
      }
    }

    if (oldestKey) {
      this.chunks.delete(oldestKey);
    }
  }

  private nextAccessStamp(): number {
    this.accessCounter += 1;
    return this.accessCounter;
  }
}
