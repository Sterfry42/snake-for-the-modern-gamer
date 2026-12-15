import {
  manhattanDistance,
  stableStringHashPositive,
  vectorKey,
  type Vector2Like,
} from '../core/math.js';
import { actorPrimaryFaction, relationBetweenFactions } from '../factions/factionRelations.js';
import type { DayPhase } from '../world/atmosphereTypes.js';
import { isTownShopRole } from '../world/townRoles.js';
import type {
  Actor,
  ActorActivity,
  ActorActivityKind,
  ActorGoal,
  ActorPresence,
  ActorScheduleRoomTarget,
  ActorTargetThreat,
} from './actorTypes.js';
import type { ActorBrainDecision } from './actorBrains.js';

interface ActorOccupant {
  id: string;
  position: Vector2Like;
  blocksMovement: boolean;
}

interface ActorMoveRequest {
  actorId: string;
  current: Vector2Like;
  preferredDirections: readonly Vector2Like[];
  canStandAt(position: Vector2Like): boolean;
}

interface ActorMoveResolution {
  actorId: string;
  from: Vector2Like;
  to: Vector2Like;
  moved: boolean;
}

interface ActorScheduleContext {
  roomNumber: number;
  dayPhase?: DayPhase;
}

export class ActorOccupancyResolver {
  private readonly occupied = new Map<string, string>();
  private readonly reserved = new Map<string, string>();

  constructor(occupants: readonly ActorOccupant[] = []) {
    for (const occupant of occupants) {
      if (occupant.blocksMovement) {
        this.occupied.set(vectorKey(occupant.position), occupant.id);
      }
    }
  }

  isOccupied(position: Vector2Like, actorId?: string): boolean {
    const key = vectorKey(position);
    const occupant = this.occupied.get(key);
    const reservation = this.reserved.get(key);
    return Boolean((occupant && occupant !== actorId) || (reservation && reservation !== actorId));
  }

  resolveMove(request: ActorMoveRequest): ActorMoveResolution {
    const fromKey = vectorKey(request.current);
    this.occupied.delete(fromKey);

    for (const direction of request.preferredDirections) {
      const next = {
        x: request.current.x + direction.x,
        y: request.current.y + direction.y,
      };
      const key = vectorKey(next);
      if (this.isOccupied(next, request.actorId) || !request.canStandAt(next)) {
        continue;
      }
      this.reserved.set(key, request.actorId);
      this.occupied.set(key, request.actorId);
      return {
        actorId: request.actorId,
        from: { ...request.current },
        to: next,
        moved: next.x !== request.current.x || next.y !== request.current.y,
      };
    }

    this.occupied.set(fromKey, request.actorId);
    return {
      actorId: request.actorId,
      from: { ...request.current },
      to: { ...request.current },
      moved: false,
    };
  }
}

export function createActorPresence(args: {
  roomId: string;
  position: Vector2Like;
  anchor?: Vector2Like;
  wanderRadius?: number;
  stationary?: boolean;
  materialized?: boolean;
}): ActorPresence {
  return {
    roomId: args.roomId,
    position: { ...args.position },
    materialized: args.materialized ?? true,
    anchor: args.anchor ? { ...args.anchor } : undefined,
    wanderRadius: args.wanderRadius,
    stationary: args.stationary,
  };
}

export function inferActorActivity(args: {
  actor: Actor;
  decision?: ActorBrainDecision;
  moved?: boolean;
  targetAdjacent?: boolean;
  roomNumber?: number;
}): ActorActivity {
  const dead = args.actor.hostility === 'dead' || args.actor.health?.state === 'dead';
  if (dead) {
    return activity('dead', 'system', args.roomNumber);
  }
  if (args.decision?.kind === 'fleeThreat' || args.actor.hostility === 'fleeing') {
    return activity('fleeing', 'brain', args.roomNumber);
  }
  if (
    args.actor.goal?.kind === 'attackActor' ||
    args.actor.goal?.reason === 'hostile-player' ||
    args.actor.flags.bloodMoonFrenzy === true
  ) {
    return activity(
      args.actor.combat?.ranged ? 'combat-ranged' : 'combat-melee',
      'combat',
      args.roomNumber,
      args.actor.goal?.targetActorId,
    );
  }
  if (args.decision?.kind === 'shareRumor' || args.targetAdjacent) {
    return activity('talking', 'social', args.roomNumber, args.decision?.targetActorId);
  }
  if (
    args.moved ||
    (args.actor.goal?.roomId && args.actor.goal.roomId !== args.actor.currentRoomId)
  ) {
    return activity('walking', 'brain', args.roomNumber);
  }
  if (args.actor.goal?.kind === 'sleep' && args.actor.flags.sleepInterrupted !== true) {
    const target = args.actor.goal.targetPosition;
    const position = args.actor.presence?.position;
    if (
      args.actor.goal.reason === 'frontier-camp' &&
      target &&
      position &&
      (position.x !== target.x || position.y !== target.y)
    ) {
      return activity('walking', 'brain', args.roomNumber);
    }
    return activity('sleeping', 'schedule', args.roomNumber);
  }
  if (args.actor.goal?.reason?.includes('shelter')) {
    return activity('sheltering', 'schedule', args.roomNumber);
  }
  if (args.actor.goal?.reason?.startsWith('observe-') === true) {
    return activity('observing-sky', 'schedule', args.roomNumber);
  }
  if (args.actor.goal?.kind === 'defendArea') {
    return activity('guarding', 'schedule', args.roomNumber);
  }
  if (args.actor.goal?.kind === 'work' && isTownShopRole(args.actor.role)) {
    return activity(workActivityForRole(args.actor.role), 'schedule', args.roomNumber);
  }
  if (args.actor.goal?.kind === 'work' && args.actor.role === 'fisher') {
    const target = args.actor.goal.targetPosition;
    const position = args.actor.presence?.position;
    if (target && position && (target.x !== position.x || target.y !== position.y))
      return activity('walking', 'brain', args.roomNumber);
    return activity('fishing', 'schedule', args.roomNumber);
  }
  if (args.actor.role === 'hunter' && args.actor.goal?.reason === 'schedule:hunt') {
    return activity('combat-ranged', 'schedule', args.roomNumber);
  }
  if (
    (args.actor.role === 'guard' || args.actor.role === 'gateGuard') &&
    args.actor.schedule?.permanentDuty
  ) {
    return activity('guarding', 'schedule', args.roomNumber);
  }
  return activity('idle', 'brain', args.roomNumber);
}

function workActivityForRole(role: Actor['role']): ActorActivityKind {
  switch (role) {
    case 'bartender':
      return 'drinking';
    case 'cardDealer':
      return 'dealing-cards';
    case 'mapper':
      return 'mapping';
    case 'potionMaker':
    case 'wizard':
      return 'alchemy';
    case 'butcher':
    case 'cook':
      return 'cooking';
    case 'physicalTrainer':
      return 'training';
    default:
      return 'merchant';
  }
}

export function selectScheduleGoal(
  actor: Actor,
  context: number | ActorScheduleContext,
): ActorGoal {
  const scheduleContext = typeof context === 'number' ? { roomNumber: context } : context;
  const dayPhase = scheduleContext.dayPhase ?? 'day';
  const routine = actor.schedule?.routines?.[dayPhase];
  if (routine) {
    const place = resolveSchedulePlace(actor, routine.roomTarget);
    return {
      kind: routine.goalKind,
      priority: routine.priority,
      roomId: place.roomId,
      targetPosition: place.targetPosition,
      reason: `schedule:${routine.behavior}`,
    };
  }
  if (actor.schedule?.permanentDuty && actor.schedule.fixedPostRoomId) {
    return {
      kind: 'defendArea',
      priority: 24,
      roomId: actor.schedule.fixedPostRoomId,
      targetPosition: actor.schedule.fixedPostPosition,
      reason: 'permanent-duty-schedule',
    };
  }
  if (dayPhase === 'night') {
    const place = resolveSchedulePlace(actor, actor.schedule?.sleepRoomId ? 'sleep' : 'home');
    return {
      kind: 'sleep',
      priority: 20,
      roomId: place.roomId,
      targetPosition: place.targetPosition,
      reason: 'night-schedule',
    };
  }
  if (dayPhase === 'dawn' || dayPhase === 'dusk') {
    const eveningSocialRoomId = actor.schedule?.workRoomId ?? actor.workRoomId;
    if (
      dayPhase === 'dusk' &&
      eveningSocialRoomId &&
      eveningSocialRoomId !== actor.currentRoomId &&
      prefersEveningSocial(actor)
    ) {
      return {
        kind: 'socialize',
        priority: 12,
        roomId: eveningSocialRoomId,
        targetPosition: actor.schedule?.workPosition,
        reason: 'evening-social-schedule',
      };
    }
    const place = resolveSchedulePlace(actor, 'home');
    return {
      kind: place.roomId ? 'goHome' : 'wander',
      priority: 12,
      roomId: place.roomId ?? actor.currentRoomId,
      targetPosition: place.targetPosition,
      reason: dayPhase === 'dawn' ? 'morning-schedule' : 'evening-schedule',
    };
  }
  if (isTownShopRole(actor.role) && (actor.schedule?.workRoomId || actor.workRoomId)) {
    const place = resolveSchedulePlace(actor, 'work');
    return {
      kind: 'work',
      priority: 18,
      roomId: place.roomId,
      targetPosition: place.targetPosition,
      reason: 'day-schedule',
    };
  }
  if (
    (actor.role === 'guard' || actor.role === 'gateGuard') &&
    actor.schedule?.patrolRoomIds?.[0]
  ) {
    const patrolRoomId = actor.schedule.patrolRoomIds[0];
    return {
      kind: 'defendArea',
      priority: 16,
      roomId: patrolRoomId,
      targetPosition:
        patrolRoomId === actor.schedule.fixedPostRoomId
          ? actor.schedule.fixedPostPosition
          : undefined,
      reason: 'patrol-schedule',
    };
  }
  const anchorRoomId = actor.schedule?.workRoomId ?? actor.workRoomId ?? actor.currentRoomId;
  const homeRoomId = actor.schedule?.sleepRoomId ?? actor.homeRoomId;
  const scheduleRoll =
    stableStringHashPositive(`${actor.id}:${Math.floor(scheduleContext.roomNumber / 2)}`) % 4;
  if (scheduleRoll === 0 && homeRoomId) {
    const place = resolveSchedulePlace(actor, actor.schedule?.sleepRoomId ? 'sleep' : 'home');
    return {
      kind: 'socialize',
      priority: 9,
      roomId: place.roomId ?? homeRoomId,
      targetPosition: place.targetPosition,
      reason: 'social-schedule',
    };
  }
  return {
    kind: scheduleRoll === 1 ? 'socialize' : 'wander',
    priority: 8,
    roomId: anchorRoomId,
    reason: 'daily-roam-schedule',
  };
}

function prefersEveningSocial(actor: Actor): boolean {
  if (actor.personality.some((tag) => tag === 'cowardly' || tag === 'paranoid')) {
    return false;
  }
  return actor.personality.some(
    (tag) =>
      tag === 'romantic' ||
      tag === 'nosy' ||
      tag === 'lonely' ||
      tag === 'sentimental' ||
      tag === 'greedy',
  );
}

function resolveSchedulePlace(
  actor: Actor,
  roomTarget: ActorScheduleRoomTarget | undefined,
): { roomId?: string; targetPosition?: { x: number; y: number } } {
  switch (roomTarget) {
    case 'home':
      return {
        roomId: actor.schedule?.homeRoomId ?? actor.homeRoomId,
        targetPosition: actor.schedule?.homePosition,
      };
    case 'work':
      return {
        roomId: actor.schedule?.workRoomId ?? actor.workRoomId,
        targetPosition: actor.schedule?.workPosition,
      };
    case 'sleep':
      return {
        roomId: actor.schedule?.sleepRoomId ?? actor.homeRoomId,
        targetPosition: actor.schedule?.sleepPosition ?? actor.schedule?.homePosition,
      };
    case 'fixedPost':
      return {
        roomId: actor.schedule?.fixedPostRoomId,
        targetPosition: actor.schedule?.fixedPostPosition,
      };
    case 'firstPatrol':
      return { roomId: actor.schedule?.patrolRoomIds?.[0] };
    case 'current':
    case undefined:
      return { roomId: actor.currentRoomId };
  }
}

export function findFactionConflictGoals(
  actors: readonly Actor[],
  canAcquireTarget?: (source: Actor, target: Actor) => boolean,
): Array<{
  actorId: string;
  goal: ActorGoal;
  activity: ActorActivity;
  threat: ActorTargetThreat;
}> {
  const updates: Array<{
    actorId: string;
    goal: ActorGoal;
    activity: ActorActivity;
    threat: ActorTargetThreat;
  }> = [];
  const liveActors = actors.filter(
    (actor) =>
      actor.currentRoomId &&
      actor.hostility !== 'dead' &&
      actor.health?.state !== 'dead' &&
      actor.health?.state !== 'downed' &&
      actor.hostility !== 'surrendering' &&
      actor.hostility !== 'downed' &&
      actor.playerHostility?.state !== 'surrendering' &&
      !actor.flags.dead &&
      !actor.flags.eaten &&
      actor.presence?.materialized &&
      actor.presence.roomId === actor.currentRoomId,
  );

  const byRoom = new Map<string, Actor[]>();
  for (const actor of liveActors) {
    const roomId = actor.currentRoomId!;
    const members = byRoom.get(roomId) ?? [];
    members.push(actor);
    byRoom.set(roomId, members);
  }
  for (const actor of liveActors) {
    // Faction membership does not conscript civilians or passive prey into combat.
    if (
      actor.role !== 'animalPredator' &&
      actor.role !== 'bandit' &&
      actor.role !== 'duelist' &&
      actor.role !== 'guard' &&
      actor.role !== 'gateGuard' &&
      !(actor.flags.source === 'enemy' && actor.combat?.armed) &&
      actor.flags.raidDefender !== true
    ) {
      continue;
    }
    const actorFaction = actorPrimaryFaction(actor);
    if (
      actor.hostility === 'fleeing' ||
      actor.playerHostility?.state === 'fleeing' ||
      (actor.playerHostility?.state === 'hostile' &&
        actor.playerHostility.reason === 'witnessed-allied-violence' &&
        actor.goal?.reason === 'hostile-player')
    )
      continue;
    // Preserve a committed non-faction fight instead of stealing its target.
    if (actor.goal?.kind === 'attackActor' && actor.goal.reason !== 'faction-conflict') continue;
    const candidates = (byRoom.get(actor.currentRoomId!) ?? []).filter((candidate) => {
      if (candidate.id === actor.id) return false;
      if (candidate.currentRoomId !== actor.currentRoomId) return false;
      const relation = relationBetweenFactions(actorFaction, actorPrimaryFaction(candidate));
      if (relation !== 'hostile' && relation !== 'war') return false;
      if (actor.role === 'animalPredator') return candidate.role === 'animalPrey';
      if (
        actor.role === 'bandit' &&
        manhattanDistance(actor.presence!.position, candidate.presence!.position) >
          (actor.goal?.targetActorId === candidate.id ? 16 : 10)
      )
        return false;
      if (
        actor.role === 'bandit' &&
        actor.goal?.targetActorId !== candidate.id &&
        canAcquireTarget &&
        !canAcquireTarget(actor, candidate)
      )
        return false;
      if (actor.role === 'guard' || actor.role === 'gateGuard') {
        return (
          candidate.role === 'bandit' ||
          candidate.role === 'thief' ||
          candidate.role === 'guard' ||
          candidate.role === 'gateGuard'
        );
      }
      return true;
    });
    const origin = actor.presence!.position;
    const target =
      candidates.find((candidate) => candidate.id === actor.goal?.targetActorId) ??
      candidates.sort(
        (a, b) =>
          manhattanDistance(origin, a.presence!.position) -
          manhattanDistance(origin, b.presence!.position),
      )[0];
    if (!target) continue;
    updates.push({
      actorId: actor.id,
      goal: {
        kind: 'attackActor',
        priority: 90,
        roomId: actor.currentRoomId,
        targetActorId: target.id,
        reason: 'faction-conflict',
      },
      activity: activity(
        actor.combat?.ranged ? 'combat-ranged' : 'combat-melee',
        'combat',
        undefined,
        target.id,
      ),
      threat: {
        targetActorId: target.id,
        source: 'faction',
        reason: 'faction-conflict',
      },
    });
  }

  return updates;
}

export function actorsAreAdjacent(
  a: ActorPresence | undefined,
  b: ActorPresence | undefined,
): boolean {
  return Boolean(
    a && b && a.roomId === b.roomId && manhattanDistance(a.position, b.position) === 1,
  );
}

function activity(
  kind: ActorActivityKind,
  source: ActorActivity['source'],
  roomNumber?: number,
  targetActorId?: string,
): ActorActivity {
  return {
    kind,
    source,
    targetActorId,
    startedAtRoomNumber: roomNumber,
  };
}
