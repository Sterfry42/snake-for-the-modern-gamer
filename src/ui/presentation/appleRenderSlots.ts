import type { AppleSnapshot } from '../../apples/types.js';
import type { Vector2Like } from '../../core/math.js';
import type { RoomSnapshot } from '../../world/types.js';

interface AppleRenderSlot {
  position: Vector2Like;
  snapshot?: AppleSnapshot;
}

/** The primary snapshot enriches one tile, not the whole room's apple collection. */
export function appleRenderSlots(
  room: Pick<RoomSnapshot, 'apple' | 'apples'>,
  primary?: AppleSnapshot,
  snapshots?: readonly AppleSnapshot[],
): AppleRenderSlot[] {
  if (snapshots !== undefined) {
    return snapshots.map((snapshot) => ({ position: snapshot.position, snapshot }));
  }
  const positions = room.apples?.length ? room.apples : room.apple ? [room.apple] : [];
  const sameTile = (a: Vector2Like, b: Vector2Like) => a.x === b.x && a.y === b.y;
  const slots: AppleRenderSlot[] = primary
    ? [{ position: primary.position, snapshot: primary }]
    : [];
  for (const position of positions) {
    if (slots.some((slot) => sameTile(slot.position, position))) continue;
    // A primary snapshot can be newer than the room's compatibility position.
    if (primary && room.apple && sameTile(room.apple, position)) continue;
    slots.push({ position });
  }
  return slots;
}

/** A spawn keeps its presentation identity when it moves, even among identical apples. */
export function applePresentationId(apple: AppleSnapshot): string {
  return apple.spawnId === undefined
    ? `apple:${apple.roomId}:${apple.typeId}`
    : `apple:${apple.roomId}:spawn:${apple.spawnId}`;
}
