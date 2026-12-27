/**
 * Persistent map pins set from signposts.
 *
 * Replaces the old single `ui.signpostPin` flag with a list, so marking a
 * second town no longer erases the first. Pins are plain room/label pairs
 * stored in a run flag; the world map draws them through the same marker
 * path as quests, and the minimap dots them in the 3×3 view.
 *
 * The wise old snake pinned all 999 rooms and still got lost.
 */

export interface MapPin {
  roomId: string;
  label: string;
}

/** Normalize stored flag data into pins, dropping malformed entries. */
export function normalizeMapPins(raw: unknown): MapPin[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (entry): entry is MapPin =>
      typeof entry === 'object' &&
      entry !== null &&
      typeof (entry as MapPin).roomId === 'string' &&
      typeof (entry as MapPin).label === 'string',
  );
}

/** Add a pin, replacing an existing pin on the same room. */
export function addMapPin(pins: readonly MapPin[], pin: MapPin): MapPin[] {
  return [...pins.filter((existing) => existing.roomId !== pin.roomId), pin];
}

export function removeMapPin(pins: readonly MapPin[], roomId: string): MapPin[] {
  return pins.filter((pin) => pin.roomId !== roomId);
}

export function hasMapPin(pins: readonly MapPin[], roomId: string): boolean {
  return pins.some((pin) => pin.roomId === roomId);
}
