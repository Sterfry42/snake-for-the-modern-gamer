import { hslToHex } from '../config/palette.js';
import { getBiomeDefinition } from '../world/biomes.js';
import { isSolidTile, tileHasTag } from '../world/tiles.js';
import { ruinSiteAt } from '../world/ruins.js';
import type { RoomSnapshot } from '../world/types.js';

export const ATLAS_STRIDE = 4;
export interface AtlasSample {
  x: number;
  y: number;
  width: number;
  height: number;
  water: number;
  rock: number;
  structure: number;
  bridge: number;
}
export interface AtlasTerrain {
  tint: number;
  cols: number;
  rows: number;
  samples: AtlasSample[];
}

/** Actual explored geometry only. No room generation or inferred obstacles. */
export function summarizeAtlasTerrain(room: RoomSnapshot): AtlasTerrain {
  const biome = room.biomeId ? getBiomeDefinition(room.biomeId) : undefined;
  const tint = biome ? hslToHex(biome.hue, Math.min(0.34, biome.saturation), 0.28) : 0x386c9c;
  const rows = room.layout.length;
  const cols = room.layout[0]?.length ?? 0;
  const samples: AtlasSample[] = [];
  for (let y = 0; y < rows; y += ATLAS_STRIDE) {
    for (let x = 0; x < cols; x += ATLAS_STRIDE) {
      const width = Math.min(ATLAS_STRIDE, cols - x);
      const height = Math.min(ATLAS_STRIDE, rows - y);
      let water = 0,
        rock = 0,
        structure = 0,
        bridge = 0;
      for (let dy = 0; dy < height; dy += 1) {
        for (let dx = 0; dx < width; dx += 1) {
          const tile = room.layout[y + dy]?.[x + dx];
          if (tileHasTag(tile, 'liquid')) water += 1;
          else if (tile === 'O') bridge += 1;
          else if (
            tileHasTag(tile, 'structure') ||
            ((room.town || room.village || room.ruinedTown || ruinSiteAt(room, x + dx, y + dy)) &&
              isSolidTile(tile))
          )
            structure += 1;
          else if (isSolidTile(tile)) rock += 1;
        }
      }
      const area = width * height;
      samples.push({
        x,
        y,
        width,
        height,
        water: water / area,
        rock: rock / area,
        structure: structure / area,
        bridge: bridge / area,
      });
    }
  }
  return { tint, cols, rows, samples };
}
