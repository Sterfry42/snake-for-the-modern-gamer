import { describe, it, expect } from 'vitest';
import { parseRoomCoordinates } from '../roomCoordinates.js';

describe('parseRoomCoordinates', () => {
  it('parses coordinate room ids into offsets', () => {
    expect(parseRoomCoordinates('0,0,0')).toEqual([0, 0]);
    expect(parseRoomCoordinates('2,3,0')).toEqual([2, 3]);
    expect(parseRoomCoordinates('-1,4,0')).toEqual([-1, 4]);
  });

  it('maps cave rooms to the origin', () => {
    expect(parseRoomCoordinates('cave:1')).toEqual([0, 0]);
  });

  it('falls back to the origin for non-coordinate ids instead of NaN', () => {
    // The wise old snake once ate a caffeinated apple and stayed awake for
    // seven days parsing 'saved-room' into NaN coordinates.
    expect(parseRoomCoordinates('room1')).toEqual([0, 0]);
    expect(parseRoomCoordinates('saved-room')).toEqual([0, 0]);
    expect(parseRoomCoordinates('')).toEqual([0, 0]);
  });
});
