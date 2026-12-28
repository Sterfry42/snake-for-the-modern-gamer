import { describe, expect, it } from 'vitest';
import {
  blastCellsInRoom,
  blastFromBomb,
  isWithinBlastRadius,
  type RadialBlastRequest,
} from '../blast.js';

const blast: RadialBlastRequest = {
  roomId: '0,0,0',
  position: { x: 2, y: 2 },
  radius: 2,
  damage: 2,
  source: 'bomb',
};

describe('RadialBlastRequest', () => {
  it('blastFromBomb copies blast fields and drops fuse/id state', () => {
    const converted = blastFromBomb({
      roomId: '1,2,0',
      position: { x: 3, y: 4 },
      radius: 5,
      damage: 3,
      enemiesOnly: true,
      attribution: 'world',
      ownerPlayerId: 'p1',
    });
    expect(converted).toMatchObject({
      roomId: '1,2,0',
      position: { x: 3, y: 4 },
      radius: 5,
      damage: 3,
      enemiesOnly: true,
      attribution: 'world',
      ownerPlayerId: 'p1',
      source: 'bomb',
    });
    expect(converted).not.toHaveProperty('fuseTicks');
    expect(converted).not.toHaveProperty('id');
  });

  it('blastFromBomb can mark a car impact', () => {
    expect(blastFromBomb(blast, 'car').source).toBe('car');
  });

  it('isWithinBlastRadius uses Euclidean distance, inclusive of the edge', () => {
    expect(isWithinBlastRadius({ x: 2, y: 2 }, blast)).toBe(true);
    expect(isWithinBlastRadius({ x: 4, y: 2 }, blast)).toBe(true);
    expect(isWithinBlastRadius({ x: 3, y: 3 }, blast)).toBe(true);
    expect(isWithinBlastRadius({ x: 4, y: 3 }, blast)).toBe(false);
    expect(isWithinBlastRadius({ x: 5, y: 2 }, blast)).toBe(false);
  });

  it('blastCellsInRoom returns in-radius cells in row-major order', () => {
    const cells = blastCellsInRoom(['.....', '.....', '.....', '.....', '.....'], blast);
    expect(cells).toEqual([
      { x: 2, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
      { x: 0, y: 2 },
      { x: 1, y: 2 },
      { x: 2, y: 2 },
      { x: 3, y: 2 },
      { x: 4, y: 2 },
      { x: 1, y: 3 },
      { x: 2, y: 3 },
      { x: 3, y: 3 },
      { x: 2, y: 4 },
    ]);
  });
});
