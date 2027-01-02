import { describe, expect, it } from 'vitest';

import { assertValidRoomId, isCoordinateRoomId, parseCoordinateRoomId } from '../roomAddress.js';

describe('room address parsing', () => {
  it('parses ordinary coordinate room ids and rejects special room ids', () => {
    expect(parseCoordinateRoomId('0,-20,-1')).toEqual({
      kind: 'coordinate',
      roomId: '0,-20,-1',
      x: 0,
      y: -20,
      z: -1,
    });
    expect(parseCoordinateRoomId('cave:0,-20,-1:0')).toBeNull();
    expect(parseCoordinateRoomId('town:eastmere')).toBeNull();
    expect(parseCoordinateRoomId('interior:general-store:0')).toBeNull();
  });

  it('stays consistent on repeated cached parses and reports coordinate ids', () => {
    const first = parseCoordinateRoomId('3,-4,5');
    const second = parseCoordinateRoomId('3,-4,5');
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
    expect(parseCoordinateRoomId('cave:1,2,3')).toBeNull();
    expect(isCoordinateRoomId('3,-4,5')).toBe(true);
    expect(isCoordinateRoomId('cave:1,2,3')).toBe(false);
  });

  it('rejects malformed NaN room ids before generation', () => {
    expect(() => assertValidRoomId('NaN,-21,NaN')).toThrow(/NaN/);
  });
});
