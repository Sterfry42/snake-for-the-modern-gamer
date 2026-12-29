import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { createHouseRoom } from '../houseRoom.js';
import { carveHouseDoor, drawHouseCube, houseDoorHalf } from '../structurePlacement.js';

function blankLayout(cols: number, rows: number): string[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => '.'));
}

describe('drawHouseCube / carveHouseDoor', () => {
  it('stamps a # border with a W interior', () => {
    const layout = blankLayout(10, 8);
    drawHouseCube(layout, 2, 1, 6, 5);

    expect(layout[1]?.join('')).toBe('..######..');
    expect(layout[2]?.join('')).toBe('..#WWWW#..');
    expect(layout[5]?.join('')).toBe('..######..');
  });

  it('carves a doorway, rug, and trim in the south wall', () => {
    const layout = blankLayout(10, 8);
    drawHouseCube(layout, 2, 1, 6, 5);
    carveHouseDoor(layout, 2, 1, 6, 5);

    // Width 6 -> doorHalf 1, centre x=5, bottom y=5.
    expect(layout[5]?.slice(2, 8).join('')).toBe('##...#');
    expect(layout[4]?.slice(2, 8).join('')).toBe('#WEEE#');
    expect(layout[3]?.slice(2, 8).join('')).toBe('#WTTT#');
  });

  it('houseDoorHalf caps the doorway for wide cubes', () => {
    expect(houseDoorHalf(6)).toBe(1);
    expect(houseDoorHalf(14)).toBe(1);
    expect(houseDoorHalf(20)).toBe(1);
    expect(houseDoorHalf(30)).toBe(1);
  });
});

describe('createHouseRoom', () => {
  it('returns a full-grid layout with a centred cube, safe area, and open doorway', () => {
    const room = createHouseRoom('0,0,0', defaultGameConfig.grid);
    const { cols, rows } = defaultGameConfig.grid;

    expect(room.layout).toHaveLength(rows);
    expect(room.layout.every((row) => row.length === cols)).toBe(true);

    // The cube border is '#' and the doorway in its south wall is open.
    const hashCells = room.layout.flatMap((row, y) =>
      [...row].flatMap((ch, x) => (ch === '#' ? [{ x, y }] : [])),
    );
    expect(hashCells.length).toBeGreaterThan(0);

    const bottom = Math.max(...hashCells.map(({ y }) => y));
    const doorway = room.layout[bottom] ?? '';
    expect(doorway).toContain('...');
    expect(doorway).not.toMatch(/^#+$/);

    // Safe area ('E') surrounds the cube and the interior uses wood ('W').
    expect(room.layout.join('')).toContain('W');
    expect(room.layout.join('')).toContain('E');
  });

  it('is deterministic for a given room id', () => {
    expect(createHouseRoom('1,2,0', defaultGameConfig.grid).layout).toEqual(
      createHouseRoom('1,2,0', defaultGameConfig.grid).layout,
    );
  });
});
