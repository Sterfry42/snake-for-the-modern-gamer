import { describe, expect, it } from 'vitest';
import {
  frontierFollowerOrders,
  frontierFormation,
  frontierFormationSlot,
  frontierTravelGroups,
  reserveFrontierSlot,
} from '../frontierFormation.js';
import { createActorFromTownResident } from '../actorFactory.js';
import { createActorPresence } from '../actorPresence.js';
import type { Actor } from '../actorTypes.js';

function member(slot: number, x: number, y: number): Actor {
  const actor = createActorFromTownResident({
    actorId: `party:${slot}`,
    residentId: `party:${slot}`,
    name: 'Guard',
    role: 'guard',
    townId: 'town',
    currentRoomId: '0,0,0',
  });
  return {
    ...actor,
    presence: createActorPresence({ roomId: '0,0,0', position: { x, y } }),
    flags: { ...actor.flags, frontierParty: 'party', frontierPartySlot: slot },
    goal: { kind: 'travelToRoom', priority: 35, roomId: '1,0,0', reason: 'frontier-party-travel' },
  };
}

describe('frontier formation geometry', () => {
  it('promotes the next surviving member and reserves follower orders', () => {
    const fallen = { ...member(0, 9, 8), hostility: 'dead' as const };
    const leader = member(1, 8, 8);
    const follower = member(2, 1, 1);
    const group = frontierTravelGroups([fallen, follower, leader]).get('party');
    expect(group?.map(({ actor }) => actor.id)).toEqual([leader.id, follower.id]);
    const orders = frontierFollowerOrders(group ?? [], { x: 1, y: 0 }, () => true);
    expect(orders.get(follower.id)).toEqual({ target: { x: 6, y: 7 }, catchUp: true });
    expect(orders.has(leader.id)).toBe(false);
  });

  it('places guards on opposite flanks, behind a leader heading east', () => {
    const leader = { x: 8, y: 8 };
    const heading = { x: 1, y: 0 };
    expect(frontierFormationSlot(leader, heading, 1, frontierFormation('guard'))).toEqual({
      x: 6,
      y: 7,
    });
    expect(frontierFormationSlot(leader, heading, 2, frontierFormation('guard'))).toEqual({
      x: 6,
      y: 9,
    });
  });

  it('keeps civilian members in single file and bandits further apart', () => {
    expect(frontierFormationSlot({ x: 8, y: 8 }, { x: 0, y: -1 }, 2, 'column')).toEqual({
      x: 8,
      y: 12,
    });
    expect(frontierFormationSlot({ x: 8, y: 8 }, { x: 1, y: 0 }, 1, 'loose')).toEqual({
      x: 5,
      y: 6,
    });
  });

  it('reserves distinct alternatives and declines when no tile is walkable', () => {
    const reserved = new Set<string>();
    const valid = (position: { x: number; y: number }) => position.y === 3 && position.x > 3;
    expect(reserveFrontierSlot({ x: 3, y: 3 }, reserved, valid)).toEqual({ x: 4, y: 3 });
    expect(reserveFrontierSlot({ x: 3, y: 3 }, reserved, valid)).toEqual({ x: 5, y: 3 });
    expect(reserveFrontierSlot({ x: 3, y: 3 }, reserved, () => false)).toBeUndefined();
  });
});
