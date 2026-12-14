import { describe, expect, it } from 'vitest';
import { reciprocalPortal, resolveTraversalArrival } from '../traversalArrival.js';
import type { RoomSnapshot } from '../types.js';

const room: RoomSnapshot = {
  id: 'cave:test:1',
  layout: ['#####', '#...#', '#...#', '#.H.#', '#####'],
  portals: [{ x: 2, y: 3, destRoomId: 'cave:test:0', destX: 2, destY: 1 }],
  biomeId: 'verdigris-basin',
  biomeTitle: 'Cave',
  backgroundColor: 0,
  wallColor: 0,
  wallOutlineColor: 0,
};

describe('traversal arrival', () => {
  it('faces into the new room, away from a reciprocal ladder', () => {
    const position = { x: 2, y: 2 };
    expect(
      resolveTraversalArrival({
        room,
        position,
        direction: { x: 0, y: 1 },
        returnConnection: reciprocalPortal(room, 'cave:test:0', position),
      }),
    ).toEqual({ position, direction: { x: 0, y: -1 } });
  });

  it('rejects occupied or invalid landings instead of mutating terrain', () => {
    expect(
      resolveTraversalArrival({
        room,
        position: { x: 2, y: 2 },
        direction: { x: 0, y: 1 },
        isBlocked: () => true,
        radius: 2,
      }),
    ).toBeUndefined();
    expect(room.layout[3]).toBe('#.H.#');
  });

  it('allows a manual stop even when every forward tile is occupied', () => {
    const position = { x: 2, y: 2 };
    const options = {
      room,
      position,
      direction: { x: 0, y: -1 },
      isBlocked: (point: { x: number; y: number }) =>
        point.x !== position.x || point.y !== position.y,
    };
    expect(resolveTraversalArrival(options)).toBeUndefined();
    expect(resolveTraversalArrival({ ...options, manualStop: true })).toEqual({
      position,
      direction: options.direction,
    });
  });

  it('can choose a clear direction without stepping onto the return ladder', () => {
    expect(
      resolveTraversalArrival({
        room,
        position: { x: 2, y: 2 },
        direction: { x: 0, y: 1 },
      })?.direction,
    ).not.toEqual({ x: 0, y: 1 });
  });
});
