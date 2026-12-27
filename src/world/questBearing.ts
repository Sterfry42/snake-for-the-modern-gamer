/**
 * Quest bearing: turn a tracked quest marker's room into an 8-way arrow
 * and a room count, so the HUD can say where to head instead of just
 * what the objective is.
 */

import { parseCoordinateRoomId } from './roomAddress.js';

const ARROWS: Record<string, string> = {
  '0,-1': '↑',
  '1,-1': '↗',
  '1,0': '→',
  '1,1': '↘',
  '0,1': '↓',
  '-1,1': '↙',
  '-1,0': '←',
  '-1,-1': '↖',
};

export interface QuestBearing {
  arrow: string;
  /** Manhattan distance in rooms between the two rooms. */
  rooms: number;
  /** Compact HUD line, e.g. "↗ 3 rooms". */
  label: string;
}

/**
 * Bearing from `fromRoomId` to `toRoomId` on the x/y plane. Returns null
 * for non-coordinate room ids, the same room, or different floors (z).
 */
export function questBearing(fromRoomId: string, toRoomId: string): QuestBearing | null {
  const from = parseCoordinateRoomId(fromRoomId);
  const to = parseCoordinateRoomId(toRoomId);
  if (!from || !to || from.z !== to.z) return null;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return null;
  const rooms = Math.abs(dx) + Math.abs(dy);
  const arrow = ARROWS[`${Math.sign(dx)},${Math.sign(dy)}`] ?? '·';
  return { arrow, rooms, label: `${arrow} ${rooms} room${rooms === 1 ? '' : 's'}` };
}
