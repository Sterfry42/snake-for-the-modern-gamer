import { manhattanDistance, vectorKey, type Vector2Like } from '../core/math.js';
import type { Actor } from './actorTypes.js';

export type FrontierFormation = 'column' | 'wedge' | 'loose';

export function frontierFormation(role: Actor['role']): FrontierFormation {
  return role === 'guard' || role === 'gateGuard'
    ? 'wedge'
    : role === 'bandit'
      ? 'loose'
      : 'column';
}

/** Rank zero is the lead actor; all other offsets are relative to their heading. */
export function frontierFormationSlot(
  leader: Vector2Like,
  heading: Vector2Like,
  rank: number,
  formation: FrontierFormation,
): Vector2Like {
  const forward =
    Math.abs(heading.x) > Math.abs(heading.y)
      ? { x: Math.sign(heading.x), y: 0 }
      : { x: 0, y: Math.sign(heading.y) || 1 };
  const side = { x: -forward.y, y: forward.x };
  const row = formation === 'column' ? rank : Math.ceil(rank / 2);
  const lateral =
    formation === 'column' || rank === 0
      ? 0
      : (rank % 2 ? -1 : 1) * row * (formation === 'loose' ? 2 : 1);
  const back = row * (formation === 'loose' ? 3 : 2);
  return {
    x: leader.x - forward.x * back + side.x * lateral,
    y: leader.y - forward.y * back + side.y * lateral,
  };
}

/** Bounded local fallback; never put two actors on the same assigned tile. */
export function reserveFrontierSlot(
  desired: Vector2Like,
  reserved: Set<string>,
  canUse: (position: Vector2Like) => boolean,
  radius = 3,
): Vector2Like | undefined {
  for (let distance = 0; distance <= radius; distance += 1) {
    for (let y = -distance; y <= distance; y += 1) {
      for (let x = -distance; x <= distance; x += 1) {
        if (Math.abs(x) + Math.abs(y) !== distance) continue;
        const position = { x: desired.x + x, y: desired.y + y };
        const key = vectorKey(position);
        if (reserved.has(key) || !canUse(position)) continue;
        reserved.add(key);
        return position;
      }
    }
  }
  return undefined;
}

export interface FrontierFormationMember {
  actor: Actor;
  position: Vector2Like;
}

export interface FrontierFormationOrder {
  target: Vector2Like;
  catchUp: boolean;
}

export function frontierTravelGroups(
  actors: readonly Actor[],
): Map<string, FrontierFormationMember[]> {
  const groups = new Map<string, FrontierFormationMember[]>();
  for (const actor of actors) {
    const party = actor.flags.frontierParty;
    if (
      typeof party !== 'string' ||
      !actor.presence?.materialized ||
      actor.goal?.reason !== 'frontier-party-travel' ||
      actor.health?.state === 'dead' ||
      actor.hostility === 'dead' ||
      actor.playerHostility?.state === 'hostile'
    )
      continue;
    const group = groups.get(party) ?? [];
    group.push({ actor, position: actor.presence.position });
    groups.set(party, group);
  }
  for (const group of groups.values()) {
    group.sort(
      (a, b) => Number(a.actor.flags.frontierPartySlot) - Number(b.actor.flags.frontierPartySlot),
    );
  }
  return groups;
}

export function frontierFollowerOrders(
  group: readonly FrontierFormationMember[],
  heading: Vector2Like,
  canUse: (actor: Actor, position: Vector2Like) => boolean,
): Map<string, FrontierFormationOrder> {
  const orders = new Map<string, FrontierFormationOrder>();
  const leader = group[0];
  if (!leader) return orders;
  const reserved = new Set([vectorKey(leader.position)]);
  const formation = frontierFormation(leader.actor.role);
  for (const [index, member] of group.entries()) {
    if (index === 0) continue;
    const desired = frontierFormationSlot(leader.position, heading, index, formation);
    const target = reserveFrontierSlot(
      desired,
      reserved,
      (position) => canUse(member.actor, position),
      2,
    );
    if (target) {
      orders.set(member.actor.id, {
        target,
        catchUp: manhattanDistance(member.position, target) > 3,
      });
    }
  }
  return orders;
}
