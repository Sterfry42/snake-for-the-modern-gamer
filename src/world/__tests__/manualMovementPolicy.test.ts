import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { createRng } from '../../core/rng.js';
import {
  getManualMovementBounds,
  isManualMovementArea,
  isManualMovementHoldActive,
} from '../manualMovementPolicy.js';
import { RoomGenerator } from '../roomGenerator.js';
import { parseCoordinateRoomId } from '../roomAddress.js';
import { SeededBiomeMap } from '../generation/biomeMap.js';
import {
  getHumanTownEntranceRoomId,
  MultiRoomStructureResolver,
} from '../generation/townStructureResolver.js';
import { createWorldGenerationIdentity } from '../generation/worldGenerationIdentity.js';

describe('manual movement hold', () => {
  const baseline = {
    paused: false,
    questOffered: false,
    minecraftMode: false,
    manualResumePending: false,
    inTurnBasedFreeZone: false,
  };

  it('holds manual movement in Minecraft mode without a resume token', () => {
    // Regression: the one-shot resume token is consumed by the first manual
    // step, and that must never end the Minecraft-mode hold.
    expect(isManualMovementHoldActive({ ...baseline, minecraftMode: true })).toBe(true);
    expect(
      isManualMovementHoldActive({
        ...baseline,
        minecraftMode: true,
        manualResumePending: false,
      }),
    ).toBe(true);
  });

  it('holds manual movement for the resume token and turn-based free zones', () => {
    expect(isManualMovementHoldActive({ ...baseline, manualResumePending: true })).toBe(true);
    expect(isManualMovementHoldActive({ ...baseline, inTurnBasedFreeZone: true })).toBe(true);
  });

  it('leaves the snake on auto-movement when nothing holds it', () => {
    expect(isManualMovementHoldActive(baseline)).toBe(false);
  });

  it('suppresses the hold while paused or a quest is offered', () => {
    expect(isManualMovementHoldActive({ ...baseline, paused: true, minecraftMode: true })).toBe(
      false,
    );
    expect(
      isManualMovementHoldActive({
        ...baseline,
        questOffered: true,
        manualResumePending: true,
      }),
    ).toBe(false);
  });
});

describe('town gate movement', () => {
  it('limits manual steps outside the gate to four tiles', () => {
    const grid = defaultGameConfig.grid;
    const seed = 'gate-policy';
    const identity = createWorldGenerationIdentity(seed);
    const resolver = new MultiRoomStructureResolver(identity, new SeededBiomeMap(identity), grid);
    const placement = resolver.resolveRegionTown(-2, -1, 0) ?? resolver.resolveRegionTown(4, 4, 0);
    if (!placement) throw new Error('Expected a town in the gate fixture region.');
    const generator = new RoomGenerator(grid, defaultGameConfig.world, createRng(seed), identity);
    const town = generator.generate(getHumanTownEntranceRoomId(placement));
    const entrance = town.town?.gates.find((gate) => gate.kind === 'entrance');
    if (!entrance) throw new Error('Expected the generated town to have an entrance gate.');
    const room = generator.generate(entrance.approachRoomId);
    expect(room.town?.gates.some((gate) => gate.id === entrance.id)).toBe(true);
    const coordinate = parseCoordinateRoomId(room.id);
    if (!coordinate) throw new Error('Expected a coordinate gate approach room.');
    const origin = { x: coordinate.x * grid.cols, y: coordinate.y * grid.rows };
    const at = (x: number, y: number) => ({ x: origin.x + x, y: origin.y + y });
    const centerX = Math.floor(grid.cols / 2);
    const centerY = Math.floor(grid.rows / 2);
    const [gateX, gateY, dx, dy] = (
      {
        east: [0, centerY, 1, 0],
        west: [grid.cols - 1, centerY, -1, 0],
        south: [centerX, 0, 0, 1],
        north: [centerX, grid.rows - 1, 0, -1],
      } as const
    )[entrance.side];
    const atDepth = (depth: number) => at(gateX + dx * depth, gateY + dy * depth);
    expect(isManualMovementArea(room, atDepth(4), grid)).toBe(true);
    expect(isManualMovementArea(room, atDepth(5), grid)).toBe(false);
    const bounds = getManualMovementBounds(room, grid)!;
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        const inside =
          x >= bounds.left &&
          x < bounds.left + bounds.width &&
          y >= bounds.top &&
          y < bounds.top + bounds.height;
        expect(isManualMovementArea(room, at(x, y), grid)).toBe(
          inside && room.layout[y][x] !== '#',
        );
      }
    }
  });
});
