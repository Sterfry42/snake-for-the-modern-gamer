/**
 * Actor Brains
 */
import { CARDINAL_DIRECTIONS, manhattanDistance, shuffle, type Vector2Like } from '../core/math.js';
import { actorIsHostileToPlayer } from './actorSpeech.js';
import type { Actor, ActorMemory, ActorRole } from './actorTypes.js';
import { canHearPersonalReport, personalReport } from '../npcs/encounterSocial.js';
import { isStationaryTownRole, isTownGuardRole } from '../world/townRoles.js';

export type ActorBrainIntentKind =
  | 'hold'
  | 'wander'
  | 'fleeThreat'
  | 'approachSocialLink'
  | 'shareRumor';

export interface ActorBrainBodySnapshot {
  relationshipId: string;
  actorId?: string;
  position: Vector2Like;
  anchor: Vector2Like;
  stationary: boolean;
  wanderRadius: number;
}

export interface ActorBrainSocialTarget {
  actorId: string;
  position: Vector2Like;
  relationship: string;
  strength?: number;
  hasRumorOpportunity?: boolean;
  memoryToShare?: ActorMemory;
  knownToPlayer?: boolean;
}

export interface ActorBrainContext {
  actor?: Actor;
  body: ActorBrainBodySnapshot;
  threats: readonly Vector2Like[];
  socialTargets: readonly ActorBrainSocialTarget[];
  roomDangerActive?: boolean;
  random(): number;
}

export interface ActorBrainDecision {
  kind: ActorBrainIntentKind;
  preferredDirections: Vector2Like[];
  moveCooldown: number;
  memoryToShare?: ActorMemory;
  targetActorId?: string;
}

const HOLD: Vector2Like = { x: 0, y: 0 };

export function decideActorBrain(context: ActorBrainContext): ActorBrainDecision {
  const actor = context.actor;
  const fear = actor?.mood.fear ?? 0;
  const stress = actor?.mood.stress ?? 0;
  const isAnchored =
    context.body.stationary ||
    (actor ? isStationaryTownRole(actor.role) || actor.role === 'goblinMerchant' : false);
  const isHostile =
    Boolean(actor && actorIsHostileToPlayer(actor)) ||
    actor?.hostility === 'fleeing' ||
    actor?.hostility === 'surrendering';
  const shouldFlee =
    context.threats.length > 0 &&
    !actor?.flags.bloodMoonFrenzy &&
    (actor?.goal?.reason === 'witnessed-violence-flee' ||
      (!isHostile &&
        !isCombatDutyRole(actor?.role) &&
        (context.roomDangerActive ||
          fear >= 30 ||
          stress >= 30 ||
          actor?.flags.raidShelter === true)));

  if (shouldFlee) {
    return {
      kind: 'fleeThreat',
      preferredDirections: directionsAwayFromNearest(context.body.position, context.threats),
      moveCooldown: 1 + Math.floor(context.random() * 2),
    };
  }

  // Casual chatter is never a competing combat AI.
  if (
    actor &&
    (actor.goal?.kind === 'attackActor' ||
      actor.goal?.reason === 'hostile-player' ||
      actor.goal?.reason === 'blood-moon' ||
      actor.hostility === 'surrendering' ||
      actor.health?.state === 'downed')
  ) {
    return { kind: 'hold', preferredDirections: [HOLD], moveCooldown: 2 };
  }
  const shareableMemory = actor ? chooseShareableMemory(actor) : undefined;
  const gossipTarget = shareableMemory
    ? chooseNearbySocialTarget(context, {
        requireAdjacent: isAnchored,
        preferRumorOpportunity: true,
      })
    : undefined;
  const gossipMemory = gossipTarget?.memoryToShare ?? shareableMemory;
  if (
    gossipMemory &&
    gossipTarget?.hasRumorOpportunity &&
    !context.roomDangerActive &&
    context.random() < 0.35
  ) {
    return {
      kind: 'shareRumor',
      preferredDirections: isAnchored
        ? [HOLD]
        : directionsToward(context.body.position, gossipTarget.position),
      moveCooldown: 4 + Math.floor(context.random() * 4),
      memoryToShare: gossipMemory,
      targetActorId: gossipTarget.actorId,
    };
  }

  const socialTarget = context.roomDangerActive
    ? undefined
    : chooseNearbySocialTarget(context, { requireAdjacent: isAnchored });
  if (!context.roomDangerActive && socialTarget && context.random() < 0.25) {
    return {
      kind: 'approachSocialLink',
      preferredDirections: isAnchored
        ? [HOLD]
        : directionsToward(context.body.position, socialTarget.position),
      moveCooldown: 4 + Math.floor(context.random() * 4),
      targetActorId: socialTarget.actorId,
    };
  }

  if (isAnchored && !isHostile) {
    return {
      kind: 'hold',
      preferredDirections: [HOLD],
      moveCooldown: 6 + Math.floor(context.random() * 6),
    };
  }

  return {
    kind: 'wander',
    preferredDirections: shuffle(context.random, [HOLD, ...CARDINAL_DIRECTIONS]),
    moveCooldown: isHostile
      ? 2 + Math.floor(context.random() * 2)
      : 5 + Math.floor(context.random() * 7),
  };
}

export function chooseShareableMemory(
  actor: Actor,
  accept: (memory: ActorMemory) => boolean = () => true,
): ActorMemory | undefined {
  for (let index = actor.memory.length - 1; index >= 0; index--) {
    const memory = actor.memory[index];
    if (!memory) continue;
    if (
      memory.type === 'personal-gossip' ||
      memory.type === 'player-aid' ||
      memory.type === 'shared-travel'
    ) {
      if (personalReport(actor, memory) && accept(memory)) return memory;
      continue;
    }
    if (
      memory.intensity >= 18 &&
      !memory.tags.includes('conversation') &&
      !memory.tags.includes('actor-asked-around') &&
      (memory.source === 'rumor' ||
        memory.source === 'heard' ||
        memory.tags.includes('rumor') ||
        memory.tags.includes('raid') ||
        memory.tags.includes('crime') ||
        memory.tags.includes('humanoid') ||
        (memory.type === 'enemy-defeated' &&
          memory.tags.includes('actor-vs-actor') &&
          memory.source === 'witnessed'))
    ) {
      if (accept(memory)) return memory;
    }
  }
  return undefined;
}

/** The same listener eligibility applies to roadside camps and ordinary conversations. */
export function canShareMemoryWith(source: Actor, target: Actor, memory: ActorMemory): boolean {
  const report = personalReport(source, memory);
  if (report) return canHearPersonalReport(source, target, report);
  return (
    memory.type !== 'personal-gossip' &&
    memory.type !== 'player-aid' &&
    memory.type !== 'shared-travel' &&
    !target.memory.some((heard) => heard.summary === memory.summary)
  );
}

function chooseNearbySocialTarget(
  context: ActorBrainContext,
  options: { requireAdjacent?: boolean; preferRumorOpportunity?: boolean } = {},
): ActorBrainSocialTarget | undefined {
  const actor = context.actor;
  if (!actor || context.socialTargets.length === 0) {
    return undefined;
  }
  let best: ActorBrainSocialTarget | undefined;
  let bestScore = -Infinity;
  let bestDistance = Infinity;
  for (const target of context.socialTargets) {
    if (options.preferRumorOpportunity && !target.hasRumorOpportunity) continue;
    const distance = manhattanDistance(context.body.position, target.position);
    if (distance > (options.requireAdjacent ? 1 : 5)) continue;
    const link = actor.relationships.find(
      (relationship) => relationship.actorId === target.actorId,
    );
    const strength = link?.strength ?? target.strength ?? 0;
    const relationshipBonus =
      link?.relationship === 'family' || link?.relationship === 'spouse'
        ? 25
        : link?.relationship === 'friend' || link?.relationship === 'lover'
          ? 16
          : link?.relationship === 'factionAlly'
            ? 8
            : 0;
    const rumorBonus = options.preferRumorOpportunity && target.hasRumorOpportunity ? 35 : 0;
    const score = strength + relationshipBonus + rumorBonus + (link ? 0 : 4) - distance * 4;
    if (!(score > 0 || (!options.preferRumorOpportunity && distance <= 2))) continue;
    if (score > bestScore || (score === bestScore && distance < bestDistance)) {
      best = target;
      bestScore = score;
      bestDistance = distance;
    }
  }
  return best;
}

function isCombatDutyRole(role: ActorRole | undefined): boolean {
  return Boolean(role && isTownGuardRole(role)) || role === 'bandit' || role === 'duelist';
}

function directionsAwayFromNearest(
  position: Vector2Like,
  threats: readonly Vector2Like[],
): Vector2Like[] {
  if (!threats.length) return [HOLD];
  const score = (direction: Vector2Like) => {
    const next = { x: position.x + direction.x, y: position.y + direction.y };
    const distances = threats.map((threat) => manhattanDistance(next, threat));
    return {
      nearest: Math.min(...distances),
      total: distances.reduce((sum, distance) => sum + distance, 0),
    };
  };
  // Maximize distance from the closest danger, then from the group as a whole.
  // Keep less favorable moves as fallbacks so a body can still leave a corner.
  return [...CARDINAL_DIRECTIONS]
    .sort((a, b) => {
      const first = score(a);
      const second = score(b);
      return second.nearest - first.nearest || second.total - first.total;
    })
    .concat(HOLD);
}

function directionsToward(position: Vector2Like, target: Vector2Like): Vector2Like[] {
  return [...CARDINAL_DIRECTIONS]
    .sort((a, b) => {
      const aDistance = manhattanDistance({ x: position.x + a.x, y: position.y + a.y }, target);
      const bDistance = manhattanDistance({ x: position.x + b.x, y: position.y + b.y }, target);
      return aDistance - bDistance;
    })
    .concat(HOLD);
}
