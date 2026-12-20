import { interiorFrame, type DoorSide } from '../layers/interiorFrame.js';
import { vectorKey, type Rect } from '../core/math.js';
import { createRng } from '../core/rng.js';
import type { RoomGenerationContext } from '../world/generation/types.js';
import { findRandomRectPlacement, fillRect, setTile } from '../world/structurePlacement.js';

export function branch(actual: Rect, side: DoorSide = 'south') {
  const { source: bounds, point } = interiorFrame(actual, side);
  const x = bounds.left + Math.floor(bounds.width / 2),
    y = bounds.top + Math.floor(bounds.height / 3);
  return {
    bounds: actual,
    side,
    teller: point({ x, y }),
    atm: point({ x: bounds.left + bounds.width - 3, y: bounds.top + bounds.height - 1 }),
    guard: point({ x: x - 3, y: bounds.top + bounds.height - 3 }),
  };
}
export function branchStaff({ teller, guard, side }: ReturnType<typeof branch>) {
  return [
    {
      id: 'teller',
      name: 'Gerald the Teller',
      role: 'shopkeeper' as const,
      x: teller.x + (side === 'east' ? -1 : side === 'west' ? 1 : 0),
      y: teller.y + (side === 'north' ? 1 : side === 'east' || side === 'west' ? 0 : -1),
    },
    { id: 'security', name: 'Penny the Guard', role: 'guard' as const, ...guard },
  ];
}
export function furnish(bounds: Rect, stamp: (x: number, y: number, tile: string) => void) {
  const { teller, atm } = branch(bounds);
  for (let dx = -3; dx <= 3; dx++) stamp(teller.x + dx, teller.y, '#');
  for (const side of [-1, 1]) {
    for (const offset of [2, 4]) stamp(teller.x + side * 5, teller.y + offset, '#');
  }
  stamp(atm.x, atm.y, '#');
}
export function placeBank(
  context: RoomGenerationContext,
  seed: string,
  forbidden: ReadonlySet<string> | undefined,
) {
  const rng = createRng(seed + ':bank:' + context.roomId);
  if (rng() >= 0.055 || context.grid.cols < 25 || context.grid.rows < 21 || context.motelPool)
    return;
  const protectedCells = new Set(forbidden);
  for (const cell of context.temperatureReliefs ?? []) protectedCells.add(vectorKey(cell));
  const { layout, grid } = context;
  const bounds = findRandomRectPlacement(layout, grid, rng, {
    width: 15,
    height: 11,
    attempts: 80,
    clearance: 1,
    forbiddenCells: protectedCells,
    margin: 5,
  });
  if (!bounds) return;
  const { left, top, width, height } = bounds;
  fillRect(layout, left, top, width, height, '#');
  fillRect(layout, left + 1, top + 1, width - 2, height - 2, 'E');
  fillRect(layout, left + 6, top + height - 1, 3, 1, 'E');
  furnish(bounds, (x, y, tile) => setTile(layout, x, y, tile));
  for (let y = top; y < top + height + 1; y++)
    for (let x = left; x < left + width; x++) protectedCells.add(vectorKey({ x, y }));
  context.protectedCells = protectedCells;
  context.bank = branch(bounds);
}
