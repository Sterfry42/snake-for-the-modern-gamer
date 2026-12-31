import type { GridConfig } from '../config/gameConfig.js';
import type { Rect, Vector2Like } from '../core/math.js';
import type { RoomSnapshot } from './types.js';
import { parseCoordinateRoomId } from './roomAddress.js';

export function getTownTurnBasedBounds(grid: Pick<GridConfig, 'cols' | 'rows'>): Rect {
  return { left: 0, top: 0, width: grid.cols, height: grid.rows };
}

function boundsForPoints(points: readonly Vector2Like[]): Rect | undefined {
  if (!points.length) return undefined;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const { x, y } of points) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

/** Canonical movement region in room-local coordinates. Walls are excluded by the predicate. */
export function getManualMovementBounds(room: RoomSnapshot, grid: GridConfig): Rect | undefined {
  if (room.layer?.kind === 'townInterior') return getTownTurnBasedBounds(grid);
  const approachGate = room.town?.gates.find((gate) => gate.approachRoomId === room.id);
  if (approachGate) {
    const radius = 4;
    const centerX = Math.floor(grid.cols / 2);
    const centerY = Math.floor(grid.rows / 2);
    const side = approachGate.side;
    const gateX = side === 'east' ? 0 : side === 'west' ? grid.cols - 1 : centerX;
    const gateY = side === 'south' ? 0 : side === 'north' ? grid.rows - 1 : centerY;
    const left = Math.max(0, gateX - radius);
    const top = Math.max(0, gateY - radius);
    return {
      left,
      top,
      width: Math.min(grid.cols, gateX + radius + 1) - left,
      height: Math.min(grid.rows, gateY + radius + 1) - top,
    };
  }
  const bounds =
    room.ruins?.find((site) => site.kind === 'church' && site.condition !== 'cleared')?.bounds ??
    room.bank?.bounds ??
    room.village?.safeArea ??
    room.goblinCamp?.safeArea ??
    room.snakeMcDonalds?.bounds ??
    room.michelinRestaurant?.bounds ??
    (room.town ? getTownTurnBasedBounds(grid) : undefined) ??
    room.molemanDigSite?.bounds ??
    room.garage?.bounds;
  if (bounds) return bounds;
  if (room.bulletTrainStation) {
    const station = room.bulletTrainStation;
    return boundsForPoints([
      { x: station.entranceX - 4, y: station.entranceY - 2 },
      { x: station.entranceX + 4, y: station.entranceY + 2 },
      ...station.decorations,
    ]);
  }
  const tags =
    room.allNiteDiner ||
    room.fireworkStand ||
    room.roadsideMonument ||
    room.jackalopeLodge ||
    room.gridironYard
      ? 'AELMNPRWFG'
      : room.questGiver
        ? 'WETG'
        : room.snakeCanes
          ? 'WETVK'
          : room.id === '0,-1,0'
            ? 'WETCKBPLDRZ'
            : '';
  if (!tags) return undefined;
  // This runs on movement queries. Accumulate extrema directly instead of
  // creating arrays and position objects for every tile on every query.
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (let y = 0; y < room.layout.length; y++) {
    const row = room.layout[y]!;
    for (let x = 0; x < row.length; x++) {
      if (!tags.includes(row[x]!)) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  return Number.isFinite(left)
    ? { left, top, width: right - left + 1, height: bottom - top + 1 }
    : undefined;
}

/**
 * Scene-level manual movement hold: true when the player advances the snake one
 * tile per keypress instead of letting the action clock slide it continuously.
 *
 * Minecraft mode is a persistent hold for the whole mode — the one-shot
 * `manualResumePending` token (the house "step out and resume" flow) must not
 * end it. The wise old snake knows a maze walked one square at a time is a
 * maze remembered one square at a time.
 */
export function isManualMovementHoldActive(state: {
  paused: boolean;
  questOffered: boolean;
  minecraftMode: boolean;
  manualResumePending: boolean;
  inTurnBasedFreeZone: boolean;
}): boolean {
  if (state.paused || state.questOffered) return false;
  return state.minecraftMode || state.manualResumePending || state.inTurnBasedFreeZone;
}

/** Only the church courtyard permits backing over a long tail. */
export function inChurch(room: RoomSnapshot, head: Vector2Like, grid: GridConfig): boolean {
  return Boolean(
    room.ruins?.some((site) => site.kind === 'church' && site.condition !== 'cleared') &&
    isManualMovementArea(room, head, grid),
  );
}

/** Shared player movement policy. This never decides whether world clocks run. */
export function isManualMovementArea(
  room: RoomSnapshot,
  head: Vector2Like,
  grid: GridConfig,
): boolean {
  const coordinate = parseCoordinateRoomId(room.id);
  const local = {
    x: head.x - (coordinate?.x ?? 0) * grid.cols,
    y: head.y - (coordinate?.y ?? 0) * grid.rows,
  };
  const tile = room.layout[local.y]?.[local.x];
  if (!tile || tile === '#') return false;
  const bounds = getManualMovementBounds(room, grid);
  if (!bounds) return false;
  return (
    local.x >= bounds.left &&
    local.y >= bounds.top &&
    local.x < bounds.left + bounds.width &&
    local.y < bounds.top + bounds.height
  );
}
