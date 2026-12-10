import type { RoomSnapshot } from './types.js';
import { hashString } from './generation/worldHash.js';

export interface ChasmTerrain {
  /** A water-mask subset, after runup and route safety have finished. */
  mask: string[];
  preview?: Pick<RoomSnapshot, 'layout' | 'backgroundColor' | 'wallColor'>;
}

export function buildChasmTerrain(
  formationId: string,
  waterCells: ReadonlySet<string>,
  layout: readonly string[],
): ChasmTerrain | undefined {
  // Select a whole formation, not each room: adjacent chasm tiles agree across seams.
  if (hashString(formationId + ':chasm') % 100 >= 18) return undefined;
  const mask = layout.map((row, y) =>
    [...row].map((tile, x) => (tile === '~' && waterCells.has(`${x},${y}`) ? '1' : '0')).join(''),
  );
  return mask.some((row) => row.includes('1')) ? { mask } : undefined;
}

export function isChasmTile(room: RoomSnapshot, x: number, y: number): boolean {
  return room.layout[y]?.[x] === '~' && room.chasm?.mask[y]?.[x] === '1';
}
