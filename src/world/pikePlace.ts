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

const MARKET_NAMES = [
  'Pike Row Market',
  'Front Street Market',
  'The Wet Block',
  'Soundview Public Market',
] as const;
const FISHMONGER_NAMES = [
  'Flipping Frank',
  'Sound Fish Sal',
  'Tossing Tess',
  'Arclight Abe',
] as const;
const FLORIST_NAMES = ['Bloom Betty', 'Fern Felipe', 'Iris of the Row', 'Mossy Marge'] as const;
const PIKE_PLACE_ATTEMPTS = 24;
const SAFE_AREA_PADDING = 4;

/**
 * Pike Place Market: awnings, counters, flying fish, and the Gum Wall.
 * The wise old snake keeps a flower stand in the back room and never admits to it.
 */
export function tryPlacePikePlace(
  layout: string[][],
  grid: GridConfig,
  rng: RandomGenerator,
  options: StructurePlacementOptions = {},
): NonNullable<RoomSnapshot['pikePlace']> | null {
  const marketWidth = 10;
  const marketHeight = 7;
  const placement = findRandomRectPlacement(layout, grid, rng, {
    width: marketWidth + SAFE_AREA_PADDING * 2,
    height: marketHeight + SAFE_AREA_PADDING * 2,
    margin: options.margin ?? 4,
    attempts: PIKE_PLACE_ATTEMPTS,
    forbiddenCells: options.forbiddenCells,
  });
  if (!placement) return null;

  fillRect(layout, placement.left, placement.top, placement.width, placement.height, 'E');

  const left = placement.left + SAFE_AREA_PADDING;
  const top = placement.top + SAFE_AREA_PADDING;

  // Two rows of stalls facing down the central aisle.
  for (const rowTop of [top, top + marketHeight - 2]) {
    fillRect(layout, left + 1, rowTop, marketWidth - 2, 1, 'S');
    fillRect(layout, left + 1, rowTop + 1, marketWidth - 2, 1, 'A');
  }

  // The Gum Wall: a strip of unbreakable regret.
  const gumWall: Array<{ x: number; y: number }> = [];
  for (let y = top + 2; y < top + 5; y += 1) {
    setTile(layout, left + marketWidth - 1, y, 'g');
    gumWall.push({ x: left + marketWidth - 1, y });
  }

  // Flower patch by the florist.
  setTile(layout, left + 2, top + 3, 'P');
  setTile(layout, left + 3, top + 4, 'P');

  const fishX = left + 3;
  const fishY = top + 2;
  const floristX = left + 6;
  const floristY = top + 3;
  setTile(layout, fishX, fishY, 'G');
  setTile(layout, floristX, floristY, 'G');

  return {
    fishmonger: createHumanoidSpawn(pickOne(FISHMONGER_NAMES, rng), fishX, fishY, 'sage-2'),
    florist: createHumanoidSpawn(pickOne(FLORIST_NAMES, rng), floristX, floristY, 'sage-1'),
    gumWall,
    marketName: pickOne(MARKET_NAMES, rng),
  };
}
