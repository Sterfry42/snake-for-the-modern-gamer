import type { Rect, Vector2Like } from '../core/math.js';
import type { LayerEntrance } from './layerTypes.js';

export type DoorSide = 'north' | 'south' | 'east' | 'west';

// The outside landing belongs to the building, independent of the player's approach.
export function doorSide(e: LayerEntrance): DoorSide {
  if (e.kind !== 'townInterior' || !e.townBuildingId || e.templateId === 'thievesGuild')
    return 'south';
  if (e.returnPosition.y !== e.y) return e.returnPosition.y < e.y ? 'north' : 'south';
  if (e.returnPosition.x !== e.x) return e.returnPosition.x < e.x ? 'west' : 'east';
  return 'south';
}

// Author in a south-door frame. Side doors swap the authoring dimensions,
// so the resulting room still fits the original rectangular board.
export function interiorFrame(bounds: Rect, side: DoorSide = 'south') {
  const { left, top, width, height } = bounds;
  const sideways = side === 'west' || side === 'east';
  const source = sideways ? { left, top, width: height, height: width } : bounds;
  function point({ x, y }: Vector2Like) {
    if (side === 'north') return { x, y: 2 * top + height - 1 - y };
    if (side === 'west') return { x: left + width - 1 - (y - top), y: top + x - left };
    if (side === 'east') return { x: left + y - top, y: top + height - 1 - (x - left) };
    return { x, y };
  }
  const door = { x: left + Math.floor(source.width / 2), y: top + source.height - 1 };
  return { source, point, door, exit: point(door), spawn: point({ ...door, y: door.y - 1 }) };
}

export function shopBounds(cols: number, rows: number) {
  return { left: 7, top: 5, width: cols - 14, height: rows - 7 };
}

export function officePoint(
  room: { layout: readonly string[]; layer?: { doorSide?: DoorSide } },
  offset: number,
  depth: number,
) {
  const { source, point } = interiorFrame(
    shopBounds(room.layout[0].length, room.layout.length),
    room.layer?.doorSide,
  );
  return point({ x: source.left + Math.floor(source.width / 2) + offset, y: source.top + depth });
}
