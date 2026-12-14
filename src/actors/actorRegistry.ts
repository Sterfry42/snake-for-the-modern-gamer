import { AnimalRegistry } from '../animals/animalRegistry.js';
import { townBusinessPolicyForRole } from '../world/townBusinessPolicy.js';
import { actorGoalEquals } from './actorTypes.js';
import type {
  Actor,
  ActorActivity,
  ActorGoal,
  ActorPresence,
  ActorPromotionReason,
  ActorSchedule,
  ActorSaveData,
} from './actorTypes.js';
import type {
  EnsureAnimalActorArgs,
  EnsureEnemyActorArgs,
  EnsureRelationshipActorArgs,
  EnsureTownResidentActorArgs,
  EnsureWandererActorArgs,
} from './actorTypes.js';
import {
  createActorFromAnimal,
  createActorFromEnemy,
  createActorFromRelationship,
  createActorFromTownResident,
  createActorFromWanderer,
} from './actorFactory.js';

const ACTOR_SAVE_VERSION = 1;
type ActorWorkKind =
  | 'schedule'
  | 'speech'
  | 'travel'
  | 'sleep-interruption'
  | 'business'
  | 'frontier-party'
  | 'active';

export class ActorRegistry {
  private readonly actors = new Map<string, Actor>();
  private readonly actorIdsByTown = new Map<string, Set<string>>();
  private readonly actorIdsByRoom = new Map<string, Set<string>>();
  private readonly workActorIds = new Map<ActorWorkKind, Set<string>>();
  private readonly promotedActorIds = new Set<string>();
  private readonly deadActorIds = new Set<string>();
  private readonly disposableDeadActorIds = new Set<string>();
  private mutationCount = 0;

  get(actorId: string): Actor | undefined {
    return this.actors.get(actorId);
  }

  has(actorId: string): boolean {
    return this.actors.has(actorId);
  }

  upsert(actor: Actor): Actor {
    const existing = this.actors.get(actor.id);
    const next = preserveActorRemains(existing, existing ? mergeActor(existing, actor) : actor);
    this.actors.set(actor.id, next);
    this.reindexActor(existing, next);
    this.mutationCount += 1;
    if (next.knownToPlayer) {
      next.knownToPlayer = true;
    }
    if (next.health?.state === 'dead' || next.hostility === 'dead') {
      this.deadActorIds.add(next.id);
    }
    return next;
  }

  update(actorId: string, updater: (actor: Actor) => Actor): Actor | undefined {
    const current = this.actors.get(actorId);
    if (!current) {
      return undefined;
    }
    const next = preserveActorRemains(current, updater(current));
    if (next === current) {
      return current;
    }
    this.actors.set(actorId, next);
    this.reindexActor(current, next);
    this.mutationCount += 1;
    if (next.health?.state === 'dead' || next.hostility === 'dead') {
      this.deadActorIds.add(next.id);
    }
    return next;
  }

  remove(actorId: string): void {
    const existing = this.actors.get(actorId);
    if (this.actors.delete(actorId)) {
      this.reindexActor(existing, undefined);
      this.mutationCount += 1;
    }
  }

  clear(): void {
    this.actors.clear();
    this.actorIdsByRoom.clear();
    this.actorIdsByTown.clear();
    this.workActorIds.clear();
    this.promotedActorIds.clear();
    this.deadActorIds.clear();
    this.disposableDeadActorIds.clear();
    this.mutationCount = 0;
  }

  getAll(): Actor[] {
    return [...this.actors.values()];
  }

  getForWork(kind: ActorWorkKind): Actor[] {
    const result: Actor[] = [];
    for (const id of this.workActorIds.get(kind) ?? []) {
      const actor = this.actors.get(id);
      if (actor) result.push(actor);
    }
    return result;
  }

  getSize(): number {
    return this.actors.size;
  }
  getWorkCount(kind: ActorWorkKind): number {
    return this.workActorIds.get(kind)?.size ?? 0;
  }

  getActiveCount(): number {
    return this.workActorIds.get('active')?.size ?? 0;
  }

  pruneDisposableDeadActors(): number {
    let removed = 0;
    for (const id of [...this.disposableDeadActorIds]) {
      const actor = this.actors.get(id);
      if (!actor || !isDisposableDeadActor(actor)) continue;
      this.deadActorIds.add(id);
      this.remove(id);
      removed++;
    }
    return removed;
  }

  getMutationCount(): number {
    return this.mutationCount;
  }

  getByRoom(roomId: string, includeRemains = false): Actor[] {
    const actorIds = this.actorIdsByRoom.get(roomId);
    if (!actorIds) {
      return [];
    }
    const actors: Actor[] = [];
    for (const actorId of actorIds) {
      const actor = this.actors.get(actorId);
      if (
        actor &&
        ((actor.health?.state !== 'dead' && actor.hostility !== 'dead') ||
          (includeRemains && actor.remains))
      ) {
        actors.push(actor);
      }
    }
    return actors;
  }

  getRoomActorCount(roomId: string): number {
    let count = 0;
    const ids = this.actorIdsByRoom.get(roomId);
    if (!ids) return count;
    for (const id of ids) {
      const actor = this.actors.get(id);
      if (actor && actor.health?.state !== 'dead' && actor.hostility !== 'dead') count++;
    }
    return count;
  }

  getByTown(townId: string): Actor[] {
    return [...(this.actorIdsByTown.get(townId) ?? [])].flatMap((id) => {
      const actor = this.actors.get(id);
      return actor ? [actor] : [];
    });
  }

  getByFaction(factionId: string): Actor[] {
    return this.getAll().filter((actor) => actor.factionId === factionId);
  }

  setPresence(actorId: string, presence: ActorPresence, nextTravelAt?: number): Actor | undefined {
    return this.update(actorId, (actor) =>
      actorPresenceEquals(actor.presence, presence) &&
      (nextTravelAt === undefined || nextTravelAt === actor.flags.actorTravelNextAtMs)
        ? actor
        : {
            ...actor,
            flags:
              nextTravelAt === undefined
                ? actor.flags
                : { ...actor.flags, actorTravelNextAtMs: nextTravelAt },
            currentRoomId: presence.roomId,
            presence,
          },
    );
  }

  setGoal(actorId: string, goal: ActorGoal, interrupt = false): Actor | undefined {
    return this.update(actorId, (actor) =>
      actorGoalEquals(actor.goal, goal)
        ? actor
        : {
            ...actor,
            goal,
            goalStack:
              interrupt && actor.goal ? [...(actor.goalStack ?? []), actor.goal] : actor.goalStack,
          },
    );
  }

  resumeInterruptedGoal(actorId: string): Actor | undefined {
    return this.update(actorId, (actor) => {
      const stack = actor.goalStack ?? [];
      if (stack.length === 0) {
        return actor;
      }
      const goal = stack[stack.length - 1] ?? actor.goal;
      return {
        ...actor,
        goal,
        goalStack: stack.slice(0, -1),
      };
    });
  }

  setActivity(actorId: string, activity: ActorActivity): Actor | undefined {
    return this.update(actorId, (actor) =>
      actorActivityEquals(actor.activity, activity) ? actor : { ...actor, activity },
    );
  }

  getKnownActors(): Actor[] {
    return this.getAll().filter((actor) => actor.knownToPlayer);
  }

  ensureTownResidentActor(args: EnsureTownResidentActorArgs): Actor {
    const incoming = createActorFromTownResident(args);
    const existing = this.actors.get(incoming.id);
    if (!existing) {
      return this.upsert(incoming);
    }
    if (existing.schedule && incoming.schedule) {
      const mergedSchedule = {
        ...existing.schedule,
        homeRoomId: incoming.schedule.homeRoomId ?? existing.schedule.homeRoomId,
        workRoomId: incoming.schedule.workRoomId ?? existing.schedule.workRoomId,
        sleepRoomId: incoming.schedule.sleepRoomId ?? existing.schedule.sleepRoomId,
        homePosition: mergeSchedulePosition(
          existing.schedule.homePosition,
          incoming.schedule.homePosition,
        ),
        workPosition: mergeSchedulePosition(
          existing.schedule.workPosition,
          incoming.schedule.workPosition,
        ),
        sleepPosition: mergeSchedulePosition(
          existing.schedule.sleepPosition,
          incoming.schedule.sleepPosition,
        ),
        fixedPostRoomId: incoming.schedule.fixedPostRoomId ?? existing.schedule.fixedPostRoomId,
        fixedPostPosition:
          incoming.schedule.fixedPostPosition ?? existing.schedule.fixedPostPosition,
      };
      if (
        existing.homeRoomId !== (existing.homeRoomId ?? incoming.homeRoomId) ||
        existing.workRoomId !== (incoming.workRoomId ?? existing.workRoomId) ||
        !actorScheduleEquals(existing.schedule, mergedSchedule)
      ) {
        return (
          this.update(existing.id, (actor) => ({
            ...actor,
            homeRoomId: actor.homeRoomId ?? incoming.homeRoomId,
            workRoomId: incoming.workRoomId ?? actor.workRoomId,
            schedule: mergedSchedule,
          })) ?? existing
        );
      }
    }
    if (!existing.schedule && incoming.schedule) {
      return (
        this.update(existing.id, (actor) => ({
          ...actor,
          homeRoomId: actor.homeRoomId ?? incoming.homeRoomId,
          workRoomId: actor.workRoomId ?? incoming.workRoomId,
          schedule: incoming.schedule,
        })) ?? existing
      );
    }
    return existing;
  }

  ensureAnimalActor(args: EnsureAnimalActorArgs): Actor {
    const definition = AnimalRegistry.getDefinition(args.animalType);
    const incoming = createActorFromAnimal(args, definition);
    const existing = this.actors.get(incoming.id);
    if (!existing && this.deadActorIds.has(incoming.id)) return deadTombstoneActor(incoming);
    if (
      existing &&
      existing.health?.current === incoming.health?.current &&
      existing.health?.max === incoming.health?.max &&
      existing.health?.state === incoming.health?.state &&
      existing.kind === incoming.kind &&
      existing.schedule
    ) {
      return existing;
    }
    return this.upsert(incoming);
  }

  ensureEnemyActor(args: EnsureEnemyActorArgs): Actor {
    const incoming = createActorFromEnemy(args);
    const existing = this.actors.get(incoming.id);
    if (!existing && this.deadActorIds.has(incoming.id)) return deadTombstoneActor(incoming);
    if (
      existing &&
      (existing.health?.state === 'dead' ||
        (existing.health?.current === incoming.health?.current &&
          existing.health?.max === incoming.health?.max &&
          existing.health?.state === incoming.health?.state &&
          existing.flags.enemyId === incoming.flags.enemyId &&
          existing.species === incoming.species &&
          (existing.schedule ||
            (incoming.species === 'snake' && existing.currentRoomId === incoming.currentRoomId))))
    ) {
      return existing;
    }
    if (existing && incoming.species === 'snake') {
      return this.upsert({
        ...existing,
        species: incoming.species,
        role: incoming.role,
        factionId: incoming.factionId,
        health: incoming.health,
        hostility: incoming.hostility,
        combat: incoming.combat,
        brainId: incoming.brainId,
        currentRoomId: incoming.currentRoomId,
        schedule: undefined,
        scheduleGoal: undefined,
        goal: undefined,
        presence: undefined,
      });
    }
    return this.upsert(incoming);
  }

  ensureRelationshipActor(args: EnsureRelationshipActorArgs): Actor {
    if (args.actorId) {
      const existing = this.actors.get(args.actorId);
      if (existing) {
        const relationshipDead = args.stage === 'dead';
        const next: Actor = {
          ...existing,
          health: relationshipDead
            ? { current: 0, max: existing.health?.max ?? 1, state: 'dead' }
            : existing.health,
          thickness:
            args.stage === 'married' || args.stage === 'lover' || existing.thickness === 'thick'
              ? 'thick'
              : existing.thickness === 'thin'
                ? 'medium'
                : existing.thickness,
          portraitId: existing.portraitId ?? args.portraitId,
          homeRoomId: existing.homeRoomId ?? args.homeRoomId,
          factionId: existing.factionId ?? args.factionId,
          brainId: existing.brainId === 'none' || !existing.brainId ? 'romance' : existing.brainId,
          hostility: relationshipDead
            ? 'dead'
            : args.stage === 'hostile' || args.stage === 'murderous'
              ? 'hostile'
              : existing.hostility,
          playerHostility:
            args.stage === 'hostile' || args.stage === 'murderous'
              ? {
                  state: 'hostile',
                  reason: 'relationship-stage-hostile',
                  startedAtRoomNumber: args.createdAtRoomNumber,
                }
              : existing.playerHostility,
          flags: {
            ...existing.flags,
            relationshipId: args.relationshipId,
            relationshipStage: args.stage,
            romanceCandidate: true,
          },
        };
        if (
          existing.flags.relationshipStage === next.flags.relationshipStage &&
          existing.health?.state === next.health?.state &&
          existing.thickness === next.thickness &&
          existing.hostility === next.hostility &&
          existing.portraitId === next.portraitId &&
          existing.homeRoomId === next.homeRoomId &&
          existing.factionId === next.factionId &&
          existing.brainId === next.brainId
        ) {
          return existing;
        }
        this.actors.set(existing.id, next);
        this.reindexActor(existing, next);
        this.mutationCount += 1;
        if (relationshipDead) {
          this.deadActorIds.add(existing.id);
        }
        return next;
      }
    }
    return this.upsert(createActorFromRelationship(args));
  }

  ensureWandererActor(args: EnsureWandererActorArgs): Actor {
    const incoming = createActorFromWanderer(args);
    return this.actors.get(incoming.id) ?? this.upsert(incoming);
  }

  promote(actorId: string, reason: ActorPromotionReason): Actor | undefined {
    const actor = this.actors.get(actorId);
    if (!actor) {
      return undefined;
    }
    const next: Actor = {
      ...actor,
      thickness: 'thick',
      knownToPlayer: true,
      flags: {
        ...actor.flags,
        promoted: true,
        promotionReason: reason,
      },
    };
    this.actors.set(actorId, next);
    this.reindexActor(actor, next);
    this.promotedActorIds.add(actorId);
    return next;
  }

  toSaveData(): ActorSaveData {
    // Historical actors ship in their compressed shape: the save never
    // carries a corpse's old schedules, memories, or opinions (see
    // compressHistoricalActor).
    const actors = Object.fromEntries(
      [...this.actors].map(([id, actor]) => [
        id,
        isDeadActor(actor) ? compressHistoricalActor(actor) : actor,
      ]),
    );
    return {
      version: ACTOR_SAVE_VERSION,
      actors,
      knownActorIds: this.getKnownActors().map((actor) => actor.id),
      promotedActorIds: [...this.promotedActorIds],
      deadActorIds: [...this.deadActorIds],
    };
  }

  loadSaveData(data: ActorSaveData | undefined | null): void {
    this.clear();
    if (!data || typeof data !== 'object') {
      return;
    }
    for (const [id, actor] of Object.entries(data.actors ?? {})) {
      if (!actor || actor.id !== id) {
        continue;
      }
      const kind = actor.flags.encounterKind;
      let restored = actor;
      if (actor.flags.source === 'enemy' && (kind === 'rival-snake' || kind === 'roaming-snake')) {
        const canonical = createActorFromEnemy({
          actorId: id,
          enemyId: String(actor.flags.enemyId ?? id),
          roomId: actor.currentRoomId ?? actor.presence?.roomId ?? '0,0,0',
          name: actor.displayName,
          encounterKind: kind,
          currentHearts: actor.health?.current,
          maxHearts: actor.health?.max,
        });
        restored = {
          ...actor,
          species: canonical.species,
          role: canonical.role,
          factionId: canonical.factionId,
          combat: canonical.combat,
          brainId: canonical.brainId,
          schedule: undefined,
          scheduleGoal: undefined,
          goal: undefined,
          presence: undefined,
        };
      }
      // Legacy saves can carry full-shape corpses; fold them into the
      // compressed historical tier on the way in, the same way load-time
      // normalization retires stale geometry flags.
      const final = isDeadActor(restored) ? compressHistoricalActor(restored) : restored;
      this.actors.set(id, final);
      this.reindexActor(undefined, final);
    }
    for (const id of data.promotedActorIds ?? []) {
      this.promotedActorIds.add(id);
    }
    for (const id of data.deadActorIds ?? []) {
      this.deadActorIds.add(id);
    }
    for (const id of data.knownActorIds ?? []) {
      const actor = this.actors.get(id);
      if (actor) {
        actor.knownToPlayer = true;
      }
    }
  }

  private reindexActor(previous: Actor | undefined, next: Actor | undefined): void {
    if (previous?.townId && previous.townId !== next?.townId) {
      const ids = this.actorIdsByTown.get(previous.townId);
      ids?.delete(previous.id);
      if (ids?.size === 0) this.actorIdsByTown.delete(previous.townId);
    }
    if (next?.townId) {
      let ids = this.actorIdsByTown.get(next.townId);
      if (!ids) {
        ids = new Set();
        this.actorIdsByTown.set(next.townId, ids);
      }
      ids.add(next.id);
    }
    const id = next?.id ?? previous?.id;
    if (id) {
      if (next && isDisposableDeadActor(next)) this.disposableDeadActorIds.add(id);
      else this.disposableDeadActorIds.delete(id);
      const active = Boolean(next && next.health?.state !== 'dead' && next.hostility !== 'dead');
      const membership: Record<ActorWorkKind, boolean> = {
        active,
        schedule: active && Boolean(next?.schedule),
        speech: active && Boolean(next?.speech),
        travel: active && Boolean(next?.goal?.roomId),
        'sleep-interruption': next?.flags.sleepInterrupted === true,
        business: active && Boolean(next && townBusinessPolicyForRole(next.role)),
        'frontier-party': active && typeof next?.flags.frontierParty === 'string',
      };
      for (const kind of Object.keys(membership) as ActorWorkKind[]) {
        let ids = this.workActorIds.get(kind);
        if (!ids) {
          ids = new Set();
          this.workActorIds.set(kind, ids);
        }
        if (membership[kind]) ids.add(id);
        else ids.delete(id);
      }
    }
    const previousRoomId = previous ? actorRoomId(previous) : undefined;
    const nextRoomId = next ? actorRoomId(next) : undefined;
    if (previous?.id && previousRoomId && previousRoomId !== nextRoomId) {
      const ids = this.actorIdsByRoom.get(previousRoomId);
      ids?.delete(previous.id);
      if (ids?.size === 0) this.actorIdsByRoom.delete(previousRoomId);
    }
    if (next?.id && nextRoomId) {
      let roomActorIds = this.actorIdsByRoom.get(nextRoomId);
      if (!roomActorIds) {
        roomActorIds = new Set();
        this.actorIdsByRoom.set(nextRoomId, roomActorIds);
      }
      roomActorIds.add(next.id);
    }
  }
}

function preserveActorRemains(previous: Actor | undefined, next: Actor): Actor {
  if (next.flags.eaten === true) {
    return next.remains ? { ...next, remains: undefined, presence: undefined } : next;
  }
  if (previous === next) return next;
  // Routine resident/guard refreshes must never relocate a corpse, replenish
  // its possessions, or turn it back into a living actor.
  if (previous?.remains) {
    return {
      ...next,
      currentRoomId: previous.currentRoomId,
      presence: previous.presence,
      hostility: 'dead',
      health: { current: 0, max: previous.health?.max ?? 1, state: 'dead' },
      remains: next.remains ?? previous.remains,
      inventory: {},
      goal: undefined,
      goalStack: undefined,
      scheduleGoal: undefined,
      speech: undefined,
      flags: {
        ...next.flags,
        dead: true,
        frontierCampfire: undefined,
        frontierCampCenter: undefined,
      },
    };
  }
  const presence = next.presence ?? previous?.presence;
  const dead = next.health?.state === 'dead' || next.hostility === 'dead';
  const wasAlive = previous && previous.health?.state !== 'dead' && previous.hostility !== 'dead';
  if (
    !dead ||
    !wasAlive ||
    next.remains ||
    !['human', 'goblin', 'moleman'].includes(next.species) ||
    !presence
  ) {
    return next;
  }
  // The moment of history: a fresh corpse enters the compressed tier. The
  // loot snapshot is copied before compression strips the living state, and
  // remains.inventory carries the possessions forward.
  return compressHistoricalActor({
    ...next,
    presence: { ...presence, materialized: true, stationary: true },
    hostility: 'dead',
    health: { current: 0, max: next.health?.max ?? 1, state: 'dead' },
    goal: undefined,
    goalStack: undefined,
    scheduleGoal: undefined,
    speech: undefined,
    flags: { ...next.flags, frontierCampfire: undefined, frontierCampCenter: undefined },
    remains: {
      kind: 'body',
      score: next.role === 'bandit' ? 6 : 2,
      inventory: { ...next.inventory },
    },
    inventory: {},
  });
}

function isDisposableDeadActor(actor: Actor): boolean {
  return (
    (actor.health?.state === 'dead' || actor.hostility === 'dead') &&
    !actor.remains &&
    actor.thickness === 'thin' &&
    !actor.knownToPlayer &&
    actor.relationships.length === 0 &&
    !actor.flags.relationshipId &&
    (actor.flags.source === 'enemy' || actor.flags.source === 'animal')
  );
}

function isDeadActor(actor: Actor): boolean {
  return actor.health?.state === 'dead' || actor.hostility === 'dead';
}

/**
 * The compressed historical tier. A dead actor keeps its identity, its
 * remains, its presence, its social links (ally burials read them), and its
 * death markers — everything a living actor carries for schedules, memories,
 * opinions, goals, and combat goes to the pyre. One canonical shape for the
 * registry, the save snapshot, and restored legacy saves alike. The wise old
 * snake remembers the dead, not their grocery lists.
 */
function compressHistoricalActor(actor: Actor): Actor {
  return {
    id: actor.id,
    kind: actor.kind,
    role: actor.role,
    species: actor.species,
    thickness: actor.thickness,
    displayName: actor.displayName,
    shortName: actor.shortName,
    epithet: actor.epithet,
    shopProfileId: actor.shopProfileId,
    factionId: actor.factionId,
    townId: actor.townId,
    homeRoomId: actor.homeRoomId,
    workRoomId: actor.workRoomId,
    currentRoomId: actor.currentRoomId,
    portraitId: actor.portraitId,
    voiceProfileId: actor.voiceProfileId,
    personality: [],
    mood: actor.mood,
    needs: actor.needs,
    opinions: {},
    relationships: actor.relationships,
    memory: [],
    health: actor.health,
    hostility: actor.hostility,
    presence: actor.presence,
    inventory: actor.inventory ?? {},
    remains: actor.remains,
    knownToPlayer: actor.knownToPlayer,
    flags: actor.flags,
    createdAtRoomNumber: actor.createdAtRoomNumber,
    lastSeenRoomNumber: actor.lastSeenRoomNumber,
  };
}

function deadTombstoneActor(actor: Actor): Actor {
  return {
    ...actor,
    hostility: 'dead',
    health: { current: 0, max: actor.health?.max ?? 1, state: 'dead' },
  };
}

function actorRoomId(actor: Actor): string | undefined {
  return actor.presence?.roomId ?? actor.currentRoomId;
}

function actorPresenceEquals(
  left: ActorPresence | undefined,
  right: ActorPresence | undefined,
): boolean {
  return (
    left === right ||
    (left?.roomId === right?.roomId &&
      left?.position.x === right?.position.x &&
      left?.position.y === right?.position.y &&
      left?.materialized === right?.materialized &&
      left?.anchor?.x === right?.anchor?.x &&
      left?.anchor?.y === right?.anchor?.y &&
      left?.wanderRadius === right?.wanderRadius &&
      left?.stationary === right?.stationary)
  );
}

function actorActivityEquals(
  left: ActorActivity | undefined,
  right: ActorActivity | undefined,
): boolean {
  return (
    left === right ||
    (left?.kind === right?.kind &&
      left?.source === right?.source &&
      left?.targetActorId === right?.targetActorId &&
      left?.label === right?.label &&
      left?.startedAtRoomNumber === right?.startedAtRoomNumber &&
      left?.endsAtRoomNumber === right?.endsAtRoomNumber)
  );
}

function actorScheduleEquals(left: ActorSchedule, right: ActorSchedule): boolean {
  return (
    left.policyId === right.policyId &&
    left.homeRoomId === right.homeRoomId &&
    left.workRoomId === right.workRoomId &&
    left.sleepRoomId === right.sleepRoomId &&
    left.homePosition?.x === right.homePosition?.x &&
    left.homePosition?.y === right.homePosition?.y &&
    left.workPosition?.x === right.workPosition?.x &&
    left.workPosition?.y === right.workPosition?.y &&
    left.sleepPosition?.x === right.sleepPosition?.x &&
    left.sleepPosition?.y === right.sleepPosition?.y &&
    left.fixedPostRoomId === right.fixedPostRoomId &&
    left.fixedPostPosition?.x === right.fixedPostPosition?.x &&
    left.fixedPostPosition?.y === right.fixedPostPosition?.y
  );
}

function mergeSchedulePosition(
  existing: { x: number; y: number } | undefined,
  incoming: { x: number; y: number } | undefined,
): { x: number; y: number } | undefined {
  if (!incoming) {
    return existing;
  }
  if (existing && incoming.x === 0 && incoming.y === 0) {
    return existing;
  }
  return incoming;
}

function mergeActor(existing: Actor, incoming: Actor): Actor {
  const existingDead = existing.health?.state === 'dead' || existing.hostility === 'dead';
  const incomingHostile =
    incoming.hostility === 'hostile' &&
    existing.hostility !== 'dead' &&
    existing.hostility !== 'downed';
  const preserveIdentity =
    existing.flags.source === 'townResident' || existing.flags.relationshipId;
  return {
    ...incoming,
    kind: preserveIdentity ? existing.kind : incoming.kind,
    role: preserveIdentity ? existing.role : incoming.role,
    species: preserveIdentity ? existing.species : incoming.species,
    personality: preserveIdentity ? existing.personality : incoming.personality,
    knownToPlayer: existing.knownToPlayer || incoming.knownToPlayer,
    focus: Math.max(existing.focus ?? 0, incoming.focus ?? 0),
    mood: existing.mood,
    needs: existing.needs,
    opinions: { ...incoming.opinions, ...existing.opinions },
    relationships:
      existing.relationships.length > 0 ? existing.relationships : incoming.relationships,
    memory: existing.memory.length > 0 ? existing.memory : incoming.memory,
    health: existingDead ? existing.health : (incoming.health ?? existing.health),
    hostility: existingDead
      ? 'dead'
      : incomingHostile
        ? incoming.hostility
        : (existing.hostility ?? incoming.hostility),
    playerHostility: incoming.playerHostility ?? existing.playerHostility,
    targetedThreat: existing.targetedThreat ?? incoming.targetedThreat,
    currentRoomId: existing.currentRoomId ?? incoming.currentRoomId,
    presence: existing.presence,
    scheduleGoal: existing.scheduleGoal ?? incoming.scheduleGoal,
    goal: existing.goal ?? incoming.goal,
    goalStack: existing.goalStack ?? incoming.goalStack,
    activity: existing.activity ?? incoming.activity,
    speech: existing.speech ?? incoming.speech,
    inventory: existing.inventory ?? incoming.inventory,
    remains: existing.remains ?? incoming.remains,
    soul: existing.soul ?? incoming.soul,
    lore: existing.lore ?? incoming.lore,
    flags: { ...incoming.flags, ...existing.flags },
  };
}
