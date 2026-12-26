import type { GridConfig } from '../config/gameConfig.js';
import type { RandomGenerator } from '../core/rng.js';
import { createHumanoidSpawn } from './humanoidSpawn.js';
import {
  fillRect,
  findRandomRectPlacement,
  pickOne,
  setTile,
  type StructurePlacementOptions,
} from './structurePlacement.js';
import type { RoomSnapshot } from './types.js';

const ATTENDANT_NAMES = [
  'Needle Ned',
  'Skydeck Sylvia',
  'Monorail Max',
  'Fairground Fran',
] as const;
const NEEDLE_ATTEMPTS = 24;
const SAFE_AREA_PADDING = 3;

/**
 * The Space Needle: base, shaft, walkable saucer, spire, and a very patient attendant.
 * Built for the 1962 World's Fair; the monorail still glides in from the future.
 */
export function tryPlaceSpaceNeedle(
  layout: string[][],
  grid: GridConfig,
  rng: RandomGenerator,
  options: StructurePlacementOptions = {},
): NonNullable<RoomSnapshot['spaceNeedle']> | null {
  const plazaWidth = 12;
  const plazaHeight = 9;
  const placement = findRandomRectPlacement(layout, grid, rng, {
    width: plazaWidth + SAFE_AREA_PADDING * 2,
    height: plazaHeight + SAFE_AREA_PADDING * 2,
    margin: options.margin ?? 4,
    attempts: NEEDLE_ATTEMPTS,
    forbiddenCells: options.forbiddenCells,
  });
  if (!placement) return null;

  fillRect(layout, placement.left, placement.top, placement.width, placement.height, 'E');

  const left = placement.left + SAFE_AREA_PADDING;
  const top = placement.top + SAFE_AREA_PADDING;
  const cx = left + Math.floor(plazaWidth / 2);

  // Needle geometry: spire above, walkable saucer, shaft, base.
  const saucer: Array<{ x: number; y: number }> = [];
  fillRect(layout, cx - 2, top, 5, 2, 'T');
  for (let y = top; y < top + 2; y += 1) {
    for (let x = cx - 2; x <= cx + 2; x += 1) {
      saucer.push({ x, y });
    }
  }
  const spireHeight = Math.min(3, top - 1);
  if (spireHeight > 0) {
    fillRect(layout, cx, top - spireHeight, 1, spireHeight, '#');
  }
  fillRect(layout, cx, top + 2, 1, 3, '#');
  fillRect(layout, cx - 1, top + 5, 3, 2, '#');

  // Streetlamps bookend the plaza.
  setTile(layout, left + 1, top + 1, 'L');
  setTile(layout, left + plazaWidth - 2, top + 1, 'L');

  const attendantX = cx + 2;
  const attendantY = top + 6;
  setTile(layout, attendantX, attendantY, 'G');

  return {
    attendant: createHumanoidSpawn(pickOne(ATTENDANT_NAMES, rng), attendantX, attendantY, 'sage-1'),
    saucer,
    baseCenter: { x: cx, y: top + 5 },
  };
}
