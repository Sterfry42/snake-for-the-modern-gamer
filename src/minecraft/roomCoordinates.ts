/**
 * Parse the (x, y) room coordinates from a room id.
 * Cave room ids ('cave:...') carry no coordinates, so they resolve to the origin.
 */
export function parseRoomCoordinates(roomId: string): [number, number] {
  if (roomId.startsWith('cave:')) return [0, 0];
  const parts = roomId.split(',').map(Number);
  // `??` does not catch NaN, and a non-coordinate room id ('room1', 'saved-room')
  // maps to NaN — guard with isFinite so the origin stays a real number.
  const x = parts[0];
  const y = parts[1];
  return [Number.isFinite(x) ? x : 0, Number.isFinite(y) ? y : 0];
}
