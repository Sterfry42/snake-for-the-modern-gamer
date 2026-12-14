import { describe, expect, it } from 'vitest';
import { resolveRoomTileStep, roomTileToWorld, roomsShareTileSpace } from '../roomTileMovement.js';

describe('room tile movement', () => {
  const grid = { cols: 32, rows: 24 };

  it('wraps a coordinate room edge without changing elevation', () => {
    expect(resolveRoomTileStep('1,-4,2', { x: 0, y: 5 }, { x: -1, y: 0 }, grid)).toEqual({
      roomId: '0,-4,2',
      position: { x: 31, y: 5 },
    });
  });

  it('keeps instances local and does not invent neighboring room IDs', () => {
    const id = 'interior:test:1';
    expect(resolveRoomTileStep(id, { x: 0, y: 5 }, { x: -1, y: 0 }, grid)).toBeNull();
    expect(roomTileToWorld(id, { x: 3, y: 4 }, grid)).toEqual({ x: 3, y: 4 });
  });

  it('shares body coordinates only within a world elevation or exact instance', () => {
    expect(roomsShareTileSpace('0,0,0', '1,0,0')).toBe(true);
    expect(roomsShareTileSpace('0,0,0', '0,0,1')).toBe(false);
    expect(roomsShareTileSpace('cave:0,0,0:0', 'cave:0,0,0:1')).toBe(false);
  });
});
