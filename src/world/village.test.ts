import { describe, expect, it } from 'vitest';
import {
  selectVillageArchetype,
  tryPlaceVillage,
  villageArchetypeAt,
  villageDressingAt,
} from './village.js';

const grid = { cols: 36, rows: 28, cell: 16 };
const empty = () => Array.from({ length: grid.rows }, () => Array<string>(grid.cols).fill('.'));

describe('living-world village archetypes', () => {
  it('selects all five types using biome, water and deterministic RNG', () => {
    expect(selectVillageArchetype('ember-waste', false, () => 0.99)).toBe('normal');
    expect(selectVillageArchetype('ember-waste', false, () => 0)).toBe('crossroads');
    expect(selectVillageArchetype('provence-valley', false, () => 0)).toBe('farming');
    expect(selectVillageArchetype('ember-waste', true, () => 0)).toBe('fishing');
    expect(selectVillageArchetype('elderwood-maze', false, () => 0)).toBe('forest');
  });

  it('keeps field art in the reserved footprint and keeps doors and residents accessible', () => {
    const layout = empty();
    const placed = tryPlaceVillage(layout, grid, () => 0, 'provence-valley');
    expect(placed?.village.archetype).toBe('farming');
    if (!placed) throw new Error('Expected village placement');
    const { village } = placed;
    const { left, top } = village.safeArea;
    expect(villageDressingAt(village, left + 11, top + 9, layout[top + 9][left + 11])).toBe(
      'field',
    );
    expect(villageDressingAt(village, left + 11, top + 9, '#')).toBeUndefined();
    expect(villageArchetypeAt(village, village.center)).toBe('farming');
    expect(villageArchetypeAt(village, { x: left - 1, y: top })).toBeUndefined();
    for (const resident of [...village.residents, village.shopkeeper]) {
      expect(layout[resident.y][resident.x]).not.toBe('#');
      expect(layout[resident.y][resident.x]).not.toBe('~');
    }
    const oldSnapshot = { ...village };
    delete oldSnapshot.archetype;
    expect(villageArchetypeAt(oldSnapshot, village.center)).toBe('normal');
  });

  it('creates a real water pool and dry boardwalk in fishing settlements', () => {
    const layout = empty();
    layout[12][4] = '~';
    const placed = tryPlaceVillage(layout, grid, () => 0, 'ember-waste');
    expect(placed?.village.archetype).toBe('fishing');
    if (!placed) throw new Error('Expected fishing village');
    const { left, top } = placed.village.safeArea;
    expect(layout[top + 12][left + 13]).toBe('~');
    expect(layout[top + 10][left + 14]).toBe('W');
    expect(villageDressingAt(placed.village, left + 14, top + 10, 'W')).toBe('boardwalk');
  });

  it('carves a forest clearing only when connected to existing paths and free of protected cells', () => {
    const forest = () =>
      Array.from({ length: grid.rows }, (_, y) =>
        Array<string>(grid.cols).fill(y === 14 ? '.' : '#'),
      );
    const blocked = forest();
    const before = blocked.map((row) => row.join(''));
    expect(
      tryPlaceVillage(blocked, grid, () => 0, 'elderwood-maze', {
        forestClearing: true,
        forbiddenCells: new Set(['18,14']),
      }),
    ).toBeNull();
    expect(blocked.map((row) => row.join(''))).toEqual(before);
    const layout = forest();
    const placed = tryPlaceVillage(layout, grid, () => 0, 'elderwood-maze', {
      forestClearing: true,
    });
    expect(placed?.village.archetype).toBe('forest');
    expect(layout[14][0]).toBe('.');
    expect(layout[14][grid.cols - 1]).toBe('.');
  });
});
