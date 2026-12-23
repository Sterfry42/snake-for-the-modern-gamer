import type { RoomSnapshot } from '../world/types.js';

// A walkable drinking fountain. Use the same location for rendering and simulation
// without stamping a new obstacle into a generated or restored town.
export function townWell(room: RoomSnapshot) {
  const town = room.town;
  if (!town || room.layer) return;
  const district = town.districtByRoomId[room.id];
  if (district !== 'townCenter' && district !== 'square') return;
  for (const [dx, dy] of [
    [2, 2],
    [-2, 2],
    [2, -2],
    [-2, -2],
    [0, 0],
  ]) {
    const x = town.center.x + dx,
      y = town.center.y + dy;
    if (room.layout[y]?.[x] !== '.' || (room.signpost?.x === x && room.signpost.y === y)) continue;
    if (town.lanterns.some((l) => l.x === x && l.y === y)) continue;
    return { x, y };
  }
  return undefined;
}
