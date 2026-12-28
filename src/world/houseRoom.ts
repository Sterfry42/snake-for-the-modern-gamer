import type { GridConfig } from '../config/gameConfig.js';
import type { RoomSnapshot } from './types.js';
import { createBiomePalette } from './biomes.js';
import { carveHouseDoor, drawHouseCube, fillRect, rowsToStrings } from './structurePlacement.js';

const HOUSE_SAFE_AREA_PADDING = 5;

// Creates a calm, open "house" room layout that we can decorate.
// Layout uses '.' for floor. Decorations will use custom letters and are non-colliding.
export function createHouseRoom(roomId: string, grid: GridConfig): RoomSnapshot {
  const cols = grid.cols;
  const rows = grid.rows;
  const layout: string[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => '.'),
  );

  // Soft, slightly brighter background for a cozy vibe
  const palette = createBiomePalette(roomId);

  // Base cozy cube centered in the room; interior = 'W' wood, border walls '#'
  const baseWidth = Math.min(14, Math.max(10, Math.floor(cols * 0.45)));
  const baseHeight = Math.min(10, Math.max(8, Math.floor(rows * 0.42)));
  const left = Math.floor(cols / 2 - baseWidth / 2);
  const top = Math.floor(rows / 2 - baseHeight / 2);
  fillRect(
    layout,
    left - HOUSE_SAFE_AREA_PADDING,
    top - HOUSE_SAFE_AREA_PADDING,
    baseWidth + HOUSE_SAFE_AREA_PADDING * 2,
    baseHeight + HOUSE_SAFE_AREA_PADDING * 2,
    'E',
  );
  drawHouseCube(layout, left, top, baseWidth, baseHeight);
  carveHouseDoor(layout, left, top, baseWidth, baseHeight);

  return {
    id: roomId,
    layout: rowsToStrings(layout),
    portals: [],
    biomeId: palette.biomeId,
    biomeTitle: palette.biomeTitle,
    backgroundColor: palette.backgroundColor,
    wallColor: palette.wallColor,
    wallOutlineColor: palette.wallOutlineColor,
  };
}
