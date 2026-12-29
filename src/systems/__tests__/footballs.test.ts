import { describe, expect, it } from 'vitest';
import {
  findGridironReceiverAt,
  isCatchableFootballTile,
  resolveStepDirection,
  stepFootballs,
  type FootballInstance,
} from '../footballs.js';
import type { RoomSnapshot } from '../../world/types.js';

const room: RoomSnapshot = {
  id: '0,0,0',
  layout: ['.......', '.......', '.......', '.......', '.......'],
  portals: [],
  biomeId: 'verdigris-basin',
  biomeTitle: 'Verdigris Basin',
  backgroundColor: 0x66aa66,
  wallColor: 0x335533,
  wallOutlineColor: 0x102010,
};

const football: FootballInstance = {
  id: 'football-1',
  roomId: '0,0,0',
  position: { x: 1, y: 2 },
  direction: { x: 1, y: 0 },
  age: 0,
  maxAge: 9,
  state: 'flying',
};

describe('football stepping', () => {
  it('moves a flying football one tile toward its direction', () => {
    const { next, events } = stepFootballs([football], room, { x: 5, y: 5 }, 7, 5);
    expect(events).toEqual([]);
    expect(next).toEqual([{ ...football, position: { x: 2, y: 2 }, age: 1 }]);
  });

  it('catches a football already on the head or stepped onto the head', () => {
    expect(
      stepFootballs([{ ...football, position: { x: 3, y: 3 } }], room, { x: 3, y: 3 }, 7, 5),
    ).toEqual({
      next: [],
      events: [{ kind: 'catch', position: { x: 3, y: 3 } }],
      changed: false,
    });
    const stepped = stepFootballs([football], room, { x: 2, y: 2 }, 7, 5);
    expect(stepped).toEqual({
      next: [],
      events: [{ kind: 'catch', position: { x: 2, y: 2 } }],
      changed: false,
    });
  });

  it('expires an aged-out football', () => {
    expect(stepFootballs([{ ...football, age: 9 }], room, { x: 5, y: 5 }, 7, 5)).toEqual({
      next: [],
      events: [],
      changed: false,
    });
  });

  it('grounds a football on a wall fumble', () => {
    const walled: RoomSnapshot = {
      ...room,
      layout: ['.......', '.......', '..#....', '.......', '.......'],
    };
    const { next, events } = stepFootballs([football], walled, { x: 5, y: 5 }, 7, 5);
    expect(events).toEqual([{ kind: 'fumble', position: { x: 1, y: 2 } }]);
    expect(next).toEqual([{ ...football, state: 'grounded', age: 0, maxAge: 3 }]);
  });

  it('turns a receiver into a returning pass', () => {
    const yard: RoomSnapshot = {
      ...room,
      gridironYard: {
        coach: { id: 'coach', name: 'Coach', x: 2, y: 2 },
        players: [],
        fieldName: 'Test Field',
      },
    };
    const { next, events } = stepFootballs([football], yard, { x: 0, y: 4 }, 7, 5);
    expect(events).toEqual([{ kind: 'pass', from: { x: 2, y: 2 }, to: { x: 0, y: 4 } }]);
    expect(next[0]).toMatchObject({
      position: { x: 2, y: 2 },
      direction: { x: -1, y: 0 },
      state: 'returning',
      age: 0,
      maxAge: 9,
    });
  });

  it('keeps tile and receiver helpers honest', () => {
    expect(isCatchableFootballTile(room, { x: 0, y: 0 }, 7, 5)).toBe(true);
    expect(isCatchableFootballTile(room, { x: 7, y: 0 }, 7, 5)).toBe(false);
    expect(findGridironReceiverAt(room, { x: 0, y: 0 })).toBeNull();
    expect(resolveStepDirection({ x: 2, y: 2 }, { x: 0, y: 4 })).toEqual({ x: -1, y: 0 });
    expect(resolveStepDirection({ x: 2, y: 2 }, { x: 2, y: 0 })).toEqual({ x: 0, y: -1 });
  });
});
