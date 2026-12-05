import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { createRng } from '../../core/rng.js';
import { isManualMovementArea } from '../manualMovementPolicy.js';
import { RoomGenerator } from '../roomGenerator.js';

describe('town gate movement', () => {
  it('limits manual steps outside the gate to four tiles', () => {
    const grid = defaultGameConfig.grid;
    const room = new RoomGenerator(
      grid,
      defaultGameConfig.world,
      createRng('gate-policy'),
    ).generate('-17,-4,0');
    expect(room.town?.gates.some((gate) => gate.approachRoomId === room.id)).toBe(true);
    const origin = { x: -17 * grid.cols, y: -4 * grid.rows };
    const at = (x: number, y: number) => ({ x: origin.x + x, y: origin.y + y });
    expect(isManualMovementArea(room, at(Math.floor(grid.cols / 2), 3), grid)).toBe(true);
    expect(isManualMovementArea(room, at(Math.floor(grid.cols / 2), 7), grid)).toBe(false);
  });
});
