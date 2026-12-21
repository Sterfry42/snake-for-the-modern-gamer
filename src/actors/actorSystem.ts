import { studioStaff } from '../dlc/staff.js';
import { realtor } from '../realty/realtor.js';
import { branchStaff } from '../bank/branch.js';
import { AnimalRegistry } from '../animals/animalRegistry.js';
import { actorPrimaryFaction, relationBetweenFactions } from '../factions/factionRelations.js';
import { actorGoalEquals } from './actorTypes.js';
import type { AnimalInstance } from '../animals/types.js';
import type { ResolvedAtmosphereView } from '../world/atmosphereTypes.js';
import type {
  CreateWorldEventInput,
  WorldEvent,
  WorldEventSaveData,
} from '../events/worldEventTypes.js';
import { WorldEventLog } from '../events/worldEventLog.js';
import type {
  RelationshipCandidateProfile,
  RelationshipState,
} from '../relationships/relationshipTypes.js';
import type { EnemyInstance } from '../systems/enemies.js';
import { stableStringHash32 } from '../core/math.js';
import type { RoomSnapshot } from '../world/types.js';
import {
  type TownResidentPresence,
  townBuildingLayerId,
  type TownResident,
  type TownStructure,
} from '../world/town.js';
import type { TownResidentRole } from '../world/townRoles.js';
import { ActorRegistry } from './actorRegistry.js';
import { createWildernessActors } from './wildernessActors.js';
import type {
  Actor,
  ActorActivity,
  ActorGoal,
  ActorMemory,
  ActorMood,
  ActorOpinion,
  ActorPlayerHostility,
  ActorPresence,
  ActorSaveData,
  ActorSocialLink,
  ActorTargetThreat,
} from './actorTypes.js';
import { actorIdForTownResident, actorIdForRelationship } from './actorFactory.js';
import {
  actorEnvironmentReactionKey,
  selectActorEnvironmentReaction,
  type ActorEnvironmentContext,
} from './actorEnvironment.js';
import { findFactionConflictGoals, selectScheduleGoal } from './actorPresence.js';
import {
  compactActorActivity,
  compactActorGoal,
  compactActorPresence,
  compactActorThreat,
  compactPlayerHostility,
  type ActorTelemetryEvent,
  type ActorTelemetryEventType,
  type ActorTelemetrySink,
} from './actorTelemetry.js';

export interface ActorSystemSaveData {
  actors: ActorSaveData;
  events: WorldEventSaveData;
}

export interface ActorSystemSyncContext {
  room: RoomSnapshot;
  animals?: readonly AnimalInstance[];
  enemies?: readonly EnemyInstance[];
  relationships?: readonly RelationshipState[];
  relationshipCandidates?: readonly RelationshipCandidateProfile[];
  roomNumber?: number;
  atmosphere?: ResolvedAtmosphereView;
}

export interface ActorScheduleUpdateContext {
  roomNumber: number;
  atmosphere?: ResolvedAtmosphereView;
}

export interface ActorTickWorkMetrics {
  brainsProcessed?: number;
  pathsRequested?: number;
  actorsMoved?: number;
  conversationsProcessed?: number;
  combatInteractions?: number;
  materializations?: number;
}

interface ActorTickRoomContext {
  loadedRoomId: string;
  atmosphere?: ResolvedAtmosphereView;
  materializeLoadedActors?: () => number;
  processLoadedActors?: () => ActorTickWorkMetrics;
  canAcquireFactionTarget?: (source: Actor, target: Actor) => boolean;
}

export interface ActorTickContext extends ActorTickRoomContext {
  nowMs: number;
  deltaMs: number;
  roomNumber: number;
  additionalRooms?: readonly ActorTickRoomContext[];
  advanceOffscreenActors?: () => number;
}

export interface ActorTickMetrics extends Required<ActorTickWorkMetrics> {
  durationMs: number;
  totalActors: number;
  activeActors: number;
  loadedRoomActors: number;
  schedulesEvaluated: number;
  schedulesPending: number;
  scheduleDurationMs: number;
  offscreenDurationMs: number;
  registryMutations: number;
  tickCount: number;
}

export class ActorSystem {
  readonly registry = new ActorRegistry();
  readonly events = new WorldEventLog();
  private telemetrySink: ActorTelemetrySink | undefined;
  private readonly scheduleDirtyActors = new Set<string>();
  private lastScheduleDayPhase: string | undefined;
  private tickCount = 0;
  private lastSlowTickTelemetryAtMs = Number.NEGATIVE_INFINITY;

  setTelemetrySink(sink: ActorTelemetrySink | undefined): void {
    this.telemetrySink = sink;
  }

  reset(): void {
    this.registry.clear();
    this.events.clear();
    this.scheduleDirtyActors.clear();
    this.lastScheduleDayPhase = undefined;
    this.tickCount = 0;
    this.lastSlowTickTelemetryAtMs = Number.NEGATIVE_INFINITY;
  }

  ensureActorsFromRoomContent(context: ActorSystemSyncContext): Actor[] {
    const actors: Actor[] = [];
    const { room, roomNumber } = context;
    for (const candidate of createWildernessActors(room, roomNumber)) {
      actors.push(this.registry.get(candidate.id) ?? this.registry.upsert(candidate));
    }

    if (room.town) {
      actors.push(...this.syncTown(room.town, room.id, roomNumber, context.atmosphere));
    }
    if (room.wizardTowerCaptives?.length) {
      actors.push(
        ...this.syncLooseHumanoids(
          `wizard-tower:${room.id}`,
          room.id,
          room.wizardTowerCaptives.map((captive) => withLooseHumanoidRole(captive, 'resident')),
          'hearthbound-remnant',
          roomNumber,
        ),
      );
    }
    if (room.village) {
      actors.push(
        ...this.syncLooseHumanoids(
          `village:${room.id}`,
          room.id,
          [
            ...room.village.residents.map((resident) =>
              withLooseHumanoidRole(resident, 'resident'),
            ),
            withLooseHumanoidRole(room.village.shopkeeper, 'shopkeeper'),
          ],
          'hearthbound-remnant',
          roomNumber,
        ),
      );
    }
    if (room.questGiver) {
      actors.push(
        ...this.syncLooseHumanoids(
          `quest:${room.id}`,
          room.id,
          [withLooseHumanoidRole(room.questGiver, 'questGiver')],
          'hearthbound-remnant',
          roomNumber,
        ),
      );
    }
    if (room.molemanDigSite) {
      const foreman = room.molemanDigSite.foreman;
      const relationshipId = `moleman:${room.id}:${foreman.id}`;
      const actorId = actorIdForRelationship(relationshipId);
      const actor =
        this.registry.get(actorId) ??
        this.registry.ensureRelationshipActor({
          actorId,
          relationshipId,
          displayName: foreman.name,
          species: 'moleman',
          personality: 'deadpan',
          factionId: 'hearthbound-remnant',
          homeRoomId: room.id,
          portraitId: 'moleman-date',
          createdAtRoomNumber: roomNumber,
        });
      if (!actor.presence)
        this.setPresence(
          actor.id,
          {
            roomId: room.id,
            position: { x: foreman.x, y: foreman.y },
            anchor: { x: foreman.x, y: foreman.y },
            materialized: true,
            stationary: true,
          },
          'dig-foreman-promoted',
        );
      actors.push(this.registry.get(actorId) ?? actor);
    }
    if (room.layer?.templateId === 'dlcStore')
      actors.push(
        ...this.syncLooseHumanoids(
          'dlc:' + room.id,
          room.id,
          studioStaff(room),
          'hearthbound-remnant',
          roomNumber,
        ),
      );
    if (room.layer?.templateId === 'realty') {
      const agent = realtor(room);
      actors.push(
        ...this.syncLooseHumanoids(
          agent.townId,
          room.id,
          [agent],
          'hearthbound-remnant',
          roomNumber,
        ),
      );
    }
    if (room.bank) {
      actors.push(
        ...this.syncLooseHumanoids(
          'bank:' + room.id,
          room.id,
          branchStaff(room.bank),
          'hearthbound-remnant',
          roomNumber,
        ),
      );
    }
    if (room.garage) {
      actors.push(
        ...this.syncLooseHumanoids(
          `garage:${room.id}`,
          room.id,
          [withLooseHumanoidRole(room.garage.mechanic, 'shopkeeper')],
          'hearthbound-remnant',
          roomNumber,
        ),
      );
    }
    if (room.goblinCamp) {
      actors.push(
        ...this.syncLooseHumanoids(
          room.goblinCamp.id,
          room.id,
          [
            withLooseHumanoidRole(room.goblinCamp.shopkeeper, 'shopkeeper'),
            ...room.goblinCamp.guards.map((guard) => withLooseHumanoidRole(guard, 'guard')),
          ],
          'goblin-camps',
          roomNumber,
        ),
      );
    }

    for (const animal of context.animals ?? []) {
      const definition = AnimalRegistry.getDefinition(animal.type);
      actors.push(
        this.registry.ensureAnimalActor({
          actorId: animal.actorId,
          animalId: animal.id,
          animalType: animal.type,
          animalName: definition.name,
          roomId: animal.roomId,
          isTamed: animal.isTamed,
          currentHearts: animal.currentHearts,
          maxHearts: definition.maxHearts,
          createdAtRoomNumber: roomNumber,
        }),
      );
    }

    for (const enemy of context.enemies ?? []) {
      actors.push(
        this.registry.ensureEnemyActor({
          actorId: enemy.actorId,
          enemyId: enemy.id,
          roomId: enemy.roomId,
          name: enemy.name,
          encounterKind: enemy.encounterKind,
          currentHearts: enemy.currentHearts,
          maxHearts: enemy.maxHearts,
          createdAtRoomNumber: roomNumber,
        }),
      );
    }

    for (const relationship of context.relationships ?? []) {
      actors.push(
        this.registry.ensureRelationshipActor({
          actorId: relationship.actorId,
          relationshipId: relationship.id,
          displayName: relationship.displayName,
          species: relationship.species,
          personality: relationship.personality,
          factionId: relationship.factionId,
          homeRoomId: relationship.homeRoomId,
          portraitId: relationship.portraitId,
          stage: relationship.stage,
          createdAtRoomNumber: roomNumber,
        }),
      );
    }

    for (const profile of context.relationshipCandidates ?? []) {
      actors.push(
        this.registry.ensureRelationshipActor({
          actorId: profile.actorId,
          relationshipId: profile.id,
          displayName: profile.displayName,
          species: profile.species,
          personality: profile.personality,
          factionId: profile.factionId,
          homeRoomId: profile.homeRoomId,
          portraitId: profile.portraitId,
          createdAtRoomNumber: roomNumber,
        }),
      );
    }

    for (const actor of actors) {
      if (actor.schedule && !actor.scheduleGoal) {
        this.scheduleDirtyActors.add(actor.id);
      }
    }
    this.processDirtySchedules(
      { roomNumber: roomNumber ?? 0, atmosphere: context.atmosphere },
      actors
        .filter((actor) => (actor.presence?.roomId ?? actor.currentRoomId) === room.id)
        .map((actor) => actor.id),
      0,
    );
    return actors;
  }

  syncTown(
    town: TownStructure,
    roomId: string,
    roomNumber?: number,
    atmosphere?: ResolvedAtmosphereView,
  ): Actor[] {
    // Room projections may be mutable. Index once per sync, preserving first-match order.
    const work = new Map<string, string>();
    const services = new Map<string, string | undefined>();
    for (const building of town.buildings ?? []) {
      if (!building.templateId) continue;
      if (!services.has(building.kind)) services.set(building.kind, townBuildingLayerId(building));
      const owner = building.ownerResidentId;
      if (
        owner !== undefined &&
        building.enterable &&
        (!town.modularPlan || building.kind !== 'residentialHome') &&
        !work.has(owner)
      )
        work.set(owner, townBuildingLayerId(building)!);
    }
    const posts = new Map<string, TownResidentPresence[]>();
    for (const presence of town.residentPresences ?? []) {
      const list = posts.get(presence.residentId);
      if (list) list.push(presence);
      else posts.set(presence.residentId, [presence]);
    }
    const actors = town.residents.map((resident) => {
      const positions = posts.get(resident.id);
      const workRoomId =
        work.get(resident.id) ??
        serviceInteriorRoomIdForResident(town, resident, services) ??
        positions?.find((p) => p.source === 'interior')?.roomId ??
        resident.workRoomId;
      const logicalRoomId =
        town.modularPlan &&
        atmosphere?.state.dayPhase === 'night' &&
        resident.homeRoomId?.endsWith(':residentialHome')
          ? resident.homeRoomId
          : (positions?.find((p) => p.roomId === roomId)?.roomId ??
            workRoomId ??
            resident.homeRoomId ??
            town.entranceRoomId);
      const presence = positions?.find((p) => p.roomId === logicalRoomId);
      const postPosition = presence
        ? { x: presence.x, y: presence.y }
        : logicalRoomId.startsWith('layer:') || town.modularPlan
          ? undefined
          : { x: resident.x, y: resident.y };
      return this.registry.ensureTownResidentActor({
        actorId: resident.actorId,
        residentId: resident.id,
        name: resident.name,
        role: resident.role,
        factionId: resident.factionId,
        townId: town.id,
        currentRoomId: logicalRoomId,
        homeRoomId: resident.homeRoomId,
        workRoomId,
        postPosition,
        portraitId: resident.portraitId,
        createdAtRoomNumber: roomNumber,
      });
    });
    this.ensureLocalSocialLinks(actors);
    for (const actor of actors) {
      if (actor.schedule && !actor.scheduleGoal) {
        this.scheduleDirtyActors.add(actor.id);
      }
    }
    this.processDirtySchedules(
      { roomNumber: roomNumber ?? 0, atmosphere },
      actors
        .filter((actor) => (actor.presence?.roomId ?? actor.currentRoomId) === roomId)
        .map((actor) => actor.id),
      0,
    );
    return actors;
  }

  private syncLooseHumanoids(
    townId: string,
    roomId: string,
    residents: Array<{
      id: string;
      name: string;
      role: TownResidentRole;
      x: number;
      y: number;
      portraitId?: string;
    }>,
    factionId: string,
    roomNumber?: number,
  ): Actor[] {
    const actors = residents.map((resident) =>
      this.registry.ensureTownResidentActor({
        actorId: actorIdForTownResident(townId, resident.id, resident.role),
        residentId: resident.id,
        name: resident.name,
        role: resident.role,
        factionId,
        townId,
        currentRoomId: roomId,
        homeRoomId: roomId,
        workRoomId: roomId,
        postPosition: { x: resident.x, y: resident.y },
        portraitId: resident.portraitId,
        createdAtRoomNumber: roomNumber,
      }),
    );
    this.ensureLocalSocialLinks(actors);
    return actors;
  }

  getActorsInRoom(roomId: string): Actor[] {
    return this.registry.getByRoom(roomId);
  }

  getActorsForTown(townId: string): Actor[] {
    return this.registry.getByTown(townId);
  }

  getActor(actorId: string): Actor | undefined {
    return this.registry.get(actorId);
  }

  requestGoal(
    actorId: string,
    goal: ActorGoal,
    options?: { interrupt?: boolean; replaceLowerPriority?: boolean },
  ): Actor | undefined {
    const previous = this.registry.get(actorId);
    if (
      previous?.goal &&
      options?.interrupt !== true &&
      goal.priority < (previous.goal.priority ?? 0) &&
      !(options?.replaceLowerPriority && previous.goal.reason === goal.reason)
    ) {
      return previous;
    }
    const mutationsBefore = this.registry.getMutationCount();
    const next = this.registry.setGoal(actorId, goal, options?.interrupt ?? false);
    if (!next) {
      return undefined;
    }
    if (this.registry.getMutationCount() === mutationsBefore) {
      return next;
    }
    const reason = goal.reason ?? 'goal-request';
    if (options?.interrupt && previous?.goal) {
      this.emitActorTelemetry('actor.goal_interrupted', next, reason, {
        previousGoal: compactActorGoal(previous.goal),
        nextGoal: compactActorGoal(next.goal),
      });
    }
    this.recordGoalChange(previous, next, goal);
    return next;
  }

  private recordGoalChange(previous: Actor | undefined, next: Actor, goal: ActorGoal): void {
    this.emitActorTelemetry('actor.goal_changed', next, goal.reason ?? 'goal-request', {
      previousGoal: compactActorGoal(previous?.goal),
      nextGoal: compactActorGoal(next.goal),
      priority: goal.priority,
    });
  }

  resumeGoal(actorId: string, reason = 'resume-interrupted-goal'): Actor | undefined {
    const previous = this.registry.get(actorId);
    const mutationsBefore = this.registry.getMutationCount();
    const next = this.registry.resumeInterruptedGoal(actorId);
    if (!next) {
      return undefined;
    }
    if (this.registry.getMutationCount() === mutationsBefore) {
      return next;
    }
    this.emitActorTelemetry('actor.goal_resumed', next, reason, {
      previousGoal: compactActorGoal(previous?.goal),
      nextGoal: compactActorGoal(next.goal),
    });
    return next;
  }

  setPresence(
    actorId: string,
    presence: ActorPresence,
    reason: string,
    nextTravelAt?: number,
  ): Actor | undefined {
    const previous = this.registry.get(actorId);
    const mutationsBefore = this.registry.getMutationCount();
    const next = this.registry.setPresence(actorId, presence, nextTravelAt);
    if (!next) {
      return undefined;
    }
    if (this.registry.getMutationCount() === mutationsBefore) {
      return next;
    }
    this.emitActorTelemetry('actor.presence_changed', next, reason, {
      previousPresence: compactActorPresence(previous?.presence),
      nextPresence: compactActorPresence(next.presence),
      fromRoomId: previous?.presence?.roomId ?? previous?.currentRoomId,
      toRoomId: presence.roomId,
      fromPosition: previous?.presence?.position ? { ...previous.presence.position } : undefined,
      toPosition: { ...presence.position },
    });
    if (previous?.presence?.materialized !== presence.materialized) {
      this.emitActorTelemetry(
        presence.materialized ? 'actor.materialized' : 'actor.dematerialized',
        next,
        reason,
        {
          previousPresence: compactActorPresence(previous?.presence),
          nextPresence: compactActorPresence(next.presence),
        },
      );
    }
    return next;
  }

  setActivity(actorId: string, activity: ActorActivity, reason: string): Actor | undefined {
    const previous = this.registry.get(actorId);
    const mutationsBefore = this.registry.getMutationCount();
    const next = this.registry.setActivity(actorId, activity);
    if (!next) {
      return undefined;
    }
    if (this.registry.getMutationCount() === mutationsBefore) {
      return next;
    }
    this.emitActorTelemetry('actor.activity_changed', next, reason, {
      previousActivity: compactActorActivity(previous?.activity),
      nextActivity: compactActorActivity(next.activity),
    });
    return next;
  }

  setTargetThreat(
    actorId: string,
    threat: ActorTargetThreat | undefined,
    reason: string,
  ): Actor | undefined {
    const previous = this.registry.get(actorId);
    if (actorThreatEquals(previous?.targetedThreat, threat)) {
      return previous;
    }
    const next = this.registry.update(actorId, (actor) => ({
      ...actor,
      targetedThreat: threat,
    }));
    if (!next) {
      return undefined;
    }
    this.emitActorTelemetry('actor.threat_changed', next, reason, {
      previousThreatState: compactActorThreat(previous?.targetedThreat),
      nextThreatState: compactActorThreat(next.targetedThreat),
      targetActorId: threat?.targetActorId,
    });
    return next;
  }

  setPlayerHostility(
    actorId: string,
    state: ActorPlayerHostility['state'],
    reason: string,
    roomNumber?: number,
  ): Actor | undefined {
    const previous = this.registry.get(actorId);
    const playerHostility: ActorPlayerHostility = {
      state,
      reason,
      startedAtRoomNumber: roomNumber,
    };
    if (
      previous?.playerHostility?.state === playerHostility.state &&
      previous.playerHostility.reason === playerHostility.reason
    ) {
      return previous;
    }
    const next = this.registry.update(actorId, (actor) => ({
      ...actor,
      hostility:
        actor.hostility === 'dead'
          ? 'dead'
          : state === 'hostile'
            ? 'hostile'
            : state === 'suspicious'
              ? 'suspicious'
              : state,
      playerHostility,
    }));
    if (!next) {
      return undefined;
    }
    this.emitActorTelemetry('actor.player_hostility_changed', next, reason, {
      previous: compactPlayerHostility(previous?.playerHostility),
      next: compactPlayerHostility(next.playerHostility),
    });
    return next;
  }

  recordActorTelemetry(
    type: ActorTelemetryEventType,
    actorId: string,
    reason: string,
    data: Record<string, unknown> = {},
  ): void {
    const actor = this.registry.get(actorId);
    if (!actor) {
      return;
    }
    this.emitActorTelemetry(type, actor, reason, data);
  }

  markSchedulesDirty(actorIds?: readonly string[]): void {
    if (actorIds) {
      for (const actorId of actorIds) {
        if (this.registry.get(actorId)?.schedule) {
          this.scheduleDirtyActors.add(actorId);
        }
      }
      return;
    }
    for (const actor of this.registry.getForWork('schedule')) {
      if (actor.schedule) {
        this.scheduleDirtyActors.add(actor.id);
      }
    }
  }

  applyScheduleGoals(context: number | ActorScheduleUpdateContext): void {
    const updateContext = typeof context === 'number' ? { roomNumber: context } : context;
    this.markSchedulesDirty();
    this.processDirtySchedules(updateContext);
    if (updateContext.atmosphere) {
      this.applyEnvironmentReactions({
        roomNumber: updateContext.roomNumber,
        atmosphere: updateContext.atmosphere.state,
        sheltered: updateContext.atmosphere.sheltered,
        effects: updateContext.atmosphere.effects,
      });
    }
  }

  tick(context: ActorTickContext): ActorTickMetrics {
    const startedAt = performance.now();
    const mutationsBefore = this.registry.getMutationCount();
    this.tickCount += 1;
    const dayPhase = context.atmosphere?.state.dayPhase;
    if (dayPhase !== this.lastScheduleDayPhase) {
      this.lastScheduleDayPhase = dayPhase;
      this.markSchedulesDirty();
    }
    const loadedRooms = [context, ...(context.additionalRooms ?? [])];
    const scheduleStarted = performance.now();
    const schedulesEvaluated = this.processDirtySchedules(
      {
        roomNumber: context.roomNumber,
        atmosphere: context.atmosphere,
      },
      loadedRooms.flatMap((room) =>
        this.registry.getByRoom(room.loadedRoomId).map((actor) => actor.id),
      ),
      32,
    );
    const scheduleDurationMs = performance.now() - scheduleStarted;
    const loadedWork: Required<ActorTickWorkMetrics> = {
      brainsProcessed: 0,
      pathsRequested: 0,
      actorsMoved: 0,
      conversationsProcessed: 0,
      combatInteractions: 0,
      materializations: 0,
    };
    for (const room of loadedRooms) {
      if (room.atmosphere) {
        this.applyEnvironmentReactions(
          {
            roomNumber: context.roomNumber,
            atmosphere: room.atmosphere.state,
            sheltered: room.atmosphere.sheltered,
            effects: room.atmosphere.effects,
          },
          room.loadedRoomId,
        );
      }
      loadedWork.materializations += room.materializeLoadedActors?.() ?? 0;
      const work = room.processLoadedActors?.() ?? {};
      loadedWork.brainsProcessed +=
        work.brainsProcessed ?? this.registry.getRoomActorCount(room.loadedRoomId);
      loadedWork.pathsRequested += work.pathsRequested ?? 0;
      loadedWork.actorsMoved += work.actorsMoved ?? 0;
      loadedWork.conversationsProcessed += work.conversationsProcessed ?? 0;
      loadedWork.materializations += work.materializations ?? 0;
      // Commit new combat intent after movement; execute it on the next tick.
      loadedWork.combatInteractions +=
        (work.combatInteractions ?? 0) +
        this.resolveFactionConflicts(room.loadedRoomId, room.canAcquireFactionTarget);
    }
    const offscreenStarted = performance.now();
    const offscreenMoves = context.advanceOffscreenActors?.() ?? 0;
    const offscreenDurationMs = performance.now() - offscreenStarted;
    this.expireSpeech(context.nowMs, context.roomNumber);
    this.registry.pruneDisposableDeadActors();
    const loadedRoomActors = loadedRooms.reduce(
      (count, room) => count + this.registry.getRoomActorCount(room.loadedRoomId),
      0,
    );
    const metrics: ActorTickMetrics = {
      durationMs: Math.max(0, performance.now() - startedAt),
      totalActors: this.registry.getSize(),
      activeActors: this.registry.getActiveCount(),
      loadedRoomActors,
      ...loadedWork,
      schedulesEvaluated,
      schedulesPending: this.scheduleDirtyActors.size,
      scheduleDurationMs,
      offscreenDurationMs,
      actorsMoved: loadedWork.actorsMoved + offscreenMoves,
      registryMutations: this.registry.getMutationCount() - mutationsBefore,
      tickCount: this.tickCount,
    };
    this.emitSystemTelemetry('actor.tick', 'actor-clock', metrics);
    if (metrics.durationMs > 16 && context.nowMs - this.lastSlowTickTelemetryAtMs >= 1_000) {
      this.lastSlowTickTelemetryAtMs = context.nowMs;
      this.emitSystemTelemetry('actor.tick_slow', 'actor-tick-over-16ms', metrics);
    }
    return metrics;
  }

  getTickCount(): number {
    return this.tickCount;
  }

  private processDirtySchedules(
    updateContext: ActorScheduleUpdateContext,
    immediate: readonly string[] = [],
    budget = Infinity,
  ): number {
    let evaluated = 0;
    const dirtyActorIds = immediate.filter((id) => this.scheduleDirtyActors.delete(id));
    let queued = 0;
    for (const id of this.scheduleDirtyActors) {
      if (queued >= budget) break;
      dirtyActorIds.push(id);
      this.scheduleDirtyActors.delete(id);
      queued++;
    }
    for (const actorId of dirtyActorIds) {
      const actor = this.registry.get(actorId);
      if (!actor?.schedule) {
        continue;
      }
      if (
        actor.health?.state === 'dead' ||
        actor.health?.state === 'downed' ||
        actor.hostility === 'dead' ||
        actor.hostility === 'surrendering'
      ) {
        continue;
      }
      evaluated += 1;
      const goal = selectScheduleGoal(actor, {
        roomNumber: updateContext.roomNumber,
        dayPhase: updateContext.atmosphere?.state.dayPhase,
      });
      const previousScheduleGoal = actor.scheduleGoal;
      const currentPriority = actor.goal?.priority ?? 0;
      const departed =
        actor.goal?.reason === 'encounter-departure' && actor.currentRoomId === actor.goal.roomId;
      const accepted =
        departed ||
        !actor.goal ||
        goal.priority >= currentPriority ||
        actor.goal.reason?.includes('schedule') ||
        actorGoalEquals(actor.goal, previousScheduleGoal);
      const scheduleChanged = !actorGoalEquals(previousScheduleGoal, goal);
      const goalChanged = accepted && !actorGoalEquals(actor.goal, goal);
      const scheduled =
        scheduleChanged || goalChanged
          ? this.registry.update(actor.id, (current) => ({
              ...current,
              scheduleGoal: goal,
              goal: goalChanged ? goal : current.goal,
              flags:
                goalChanged && current.flags.actorTravelRetryKey
                  ? {
                      ...current.flags,
                      actorTravelNextAtMs: undefined,
                      actorTravelRetryKey: undefined,
                      actorTravelRetryCount: undefined,
                      actorTravelRetryReason: undefined,
                    }
                  : current.flags,
            }))
          : actor;
      if (scheduled && scheduleChanged) {
        this.emitActorTelemetry('actor.schedule_changed', scheduled, goal.reason ?? 'schedule', {
          dayPhase: updateContext.atmosphere?.state.dayPhase,
          schedulePolicy: actor.schedule
            ? {
                policyId: actor.schedule.policyId,
                preferredBehavior:
                  actor.schedule.routines?.[updateContext.atmosphere?.state.dayPhase ?? 'day']
                    ?.behavior,
                permanentDuty: actor.schedule.permanentDuty,
                fixedPostRoomId: actor.schedule.fixedPostRoomId,
              }
            : null,
          previousBaseGoal: compactActorGoal(previousScheduleGoal),
          scheduleGoal: compactActorGoal(goal),
          accepted,
        });
      }
      if (scheduled && goalChanged) {
        this.recordGoalChange(actor, scheduled, goal);
      }
    }
    return evaluated;
  }

  private applyEnvironmentReactions(context: ActorEnvironmentContext, roomId?: string): void {
    const actors = roomId ? this.registry.getByRoom(roomId) : this.registry.getAll();
    const environmentKey = actorEnvironmentReactionKey(context);
    for (const actor of actors) {
      if (actor.flags.roadDriverState === 'driving') continue;
      // The reaction key is also the existing mutation gate. Check it before
      // building goals, activities, and mood/needs deltas for unchanged weather.
      if (actor.flags.lastEnvironmentReactionKey === environmentKey) continue;
      const reaction = selectActorEnvironmentReaction(actor, context);
      if (!reaction) {
        continue;
      }
      const applyDeltas = actor.flags.lastEnvironmentReactionKey !== reaction.environmentKey;
      if (!applyDeltas) {
        continue;
      }
      const currentPriority = actor.goal?.priority ?? 0;
      const nextGoal =
        reaction.goal && (!actor.goal || reaction.goal.priority >= currentPriority)
          ? reaction.goal
          : !reaction.goal && isTemporaryEnvironmentGoal(actor.goal)
            ? (actor.scheduleGoal ?? actor.goal)
            : actor.goal;
      this.registry.update(actor.id, (current) => ({
        ...current,
        goal: nextGoal,
        activity: reaction.activity ?? current.activity,
        speech: reaction.speech ?? current.speech,
        mood: {
          ...current.mood,
          fear: shift(current.mood.fear, applyDeltas ? (reaction.moodDelta?.fear ?? 0) : 0),
          stress: shift(current.mood.stress, applyDeltas ? (reaction.moodDelta?.stress ?? 0) : 0),
          curiosity: shift(
            current.mood.curiosity,
            applyDeltas ? (reaction.moodDelta?.curiosity ?? 0) : 0,
          ),
          hunger: shift(current.mood.hunger, applyDeltas ? (reaction.moodDelta?.hunger ?? 0) : 0),
        },
        needs: {
          ...current.needs,
          safety: shift(current.needs.safety, applyDeltas ? (reaction.needsDelta?.safety ?? 0) : 0),
          rest: shift(current.needs.rest, applyDeltas ? (reaction.needsDelta?.rest ?? 0) : 0),
          social: shift(current.needs.social, applyDeltas ? (reaction.needsDelta?.social ?? 0) : 0),
          duty: shift(current.needs.duty, applyDeltas ? (reaction.needsDelta?.duty ?? 0) : 0),
        },
        flags: {
          ...current.flags,
          lastEnvironmentReactionKey: reaction.environmentKey,
        },
      }));
    }
  }

  resolveFactionConflicts(
    roomId: string,
    canAcquireTarget?: (source: Actor, target: Actor) => boolean,
  ): number {
    const actors = this.getActorsInRoom(roomId).filter(
      (actor) => actor.flags.roadDriverState !== 'driving',
    );
    const updates = findFactionConflictGoals(actors, canAcquireTarget);
    let interactions = 0;
    for (const update of updates) {
      const actor = this.registry.get(update.actorId);
      if (!actor) {
        continue;
      }
      const alreadyTargeting =
        actor.targetedThreat?.targetActorId === update.threat.targetActorId &&
        actor.goal?.kind === 'attackActor' &&
        actor.goal.targetActorId === update.threat.targetActorId;
      if (alreadyTargeting) {
        continue;
      }
      interactions += 1;
      this.setTargetThreat(
        update.actorId,
        { ...update.threat, startedAtRoomNumber: actor.targetedThreat?.startedAtRoomNumber },
        'faction-conflict',
      );
      this.requestGoal(update.actorId, update.goal, {
        interrupt:
          actor.goal?.kind !== 'attackActor' ||
          actor.goal.targetActorId !== update.goal.targetActorId,
      });
      this.setActivity(update.actorId, update.activity, 'faction-conflict');
      const next = this.registry.update(update.actorId, (current) => ({
        ...current,
        mood: {
          ...current.mood,
          anger: Math.min(100, current.mood.anger + 18),
          stress: Math.min(100, current.mood.stress + 8),
        },
      }));
      if (next && !alreadyTargeting) {
        this.emitActorTelemetry('actor.combat_started', next, 'faction-conflict', {
          sourceActorId: update.actorId,
          targetActorId: update.threat.targetActorId,
        });
      }
    }
    const active = new Set(updates.map((update) => update.actorId));
    for (const actor of actors) {
      if (actor.goal?.reason !== 'faction-conflict' || active.has(actor.id)) continue;
      this.setTargetThreat(actor.id, undefined, 'faction-target-unavailable');
      this.registry.completeGoal(actor.id, 'faction-conflict');
      this.emitActorTelemetry('actor.combat_ended', actor, 'faction-target-unavailable', {
        targetActorId: actor.goal.targetActorId,
      });
    }
    return interactions;
  }

  private expireSpeech(nowMs: number, roomNumber: number): void {
    for (const actor of this.registry.getForWork('speech')) {
      const expiredByTime =
        actor.speech?.expiresAtMs !== undefined && actor.speech.expiresAtMs <= nowMs;
      const expiredByRoom =
        actor.speech?.expiresAtMs === undefined &&
        actor.speech?.expiresAtRoomNumber !== undefined &&
        actor.speech.expiresAtRoomNumber <= roomNumber;
      if (!expiredByTime && !expiredByRoom) {
        continue;
      }
      this.registry.update(actor.id, (current) => ({ ...current, speech: undefined }));
    }
  }

  emitWorldEvent(input: CreateWorldEventInput): WorldEvent {
    const witnessActorIds =
      input.witnessActorIds ??
      (input.tags?.includes('unwitnessed')
        ? []
        : input.roomId
          ? this.getActorsInRoom(input.roomId)
              .map((actor) => actor.id)
              .filter(
                (actorId) =>
                  actorId !== input.sourceActorId &&
                  !(input.targetActorIds ?? []).includes(actorId),
              )
          : []);
    const event = this.events.add({ ...input, witnessActorIds });
    this.applyEventMemory(event);
    return event;
  }

  toSaveData(): ActorSystemSaveData {
    this.registry.pruneDisposableDeadActors();
    return {
      actors: this.registry.toSaveData(),
      events: this.events.toSaveData(),
    };
  }

  loadSaveData(data: ActorSystemSaveData | ActorSaveData | undefined | null): void {
    this.reset();
    if (!data) {
      return;
    }
    if ('actors' in data && 'events' in data) {
      this.registry.loadSaveData(data.actors);
      this.events.loadSaveData(data.events);
      this.markSchedulesDirty();
      return;
    }
    this.registry.loadSaveData(data);
    this.markSchedulesDirty();
  }

  private applyEventMemory(event: WorldEvent): void {
    // Resolve victims once, before any witness or victim state is mutated.
    const victims = event.targetActorIds.flatMap((id) => {
      const actor = this.registry.get(id);
      return actor ? [actor] : [];
    });
    const actorIds = new Set<string>([
      ...(event.sourceActorId ? [event.sourceActorId] : []),
      ...event.targetActorIds,
      ...event.witnessActorIds,
    ]);
    for (const actorId of actorIds) {
      this.registry.update(actorId, (actor) => {
        const memorySource =
          actor.id === event.sourceActorId || event.targetActorIds.includes(actor.id)
            ? 'personal'
            : 'witnessed';
        return applyEventConsequences(
          {
            ...actor,
            memory: addMemory(actor, {
              id: `memory:${event.id}:${actor.id}`,
              eventId: event.id,
              type: event.type,
              summary: event.summary,
              source: memorySource,
              intensity: event.severity,
              roomId: event.roomId,
              targetActorIds: event.targetActorIds,
              tags: event.tags,
              createdAtRoomNumber: event.createdAtRoomNumber,
            }),
          },
          event,
          memorySource,
          victims,
        );
      });
    }
  }

  private ensureLocalSocialLinks(actors: readonly Actor[]): void {
    const socialActors = actors.filter(
      (actor) => actor.species === 'human' || actor.species === 'goblin',
    );
    if (socialActors.length < 2) {
      return;
    }
    socialActors.forEach((actor, index) => {
      const target = socialActors[(index + 1) % socialActors.length];
      if (
        !target ||
        target.id === actor.id ||
        actor.relationships.some((link) => link.actorId === target.id)
      ) {
        return;
      }
      const relationship = socialRelationshipFor(actor.id, target.id);
      this.registry.update(actor.id, (current) => ({
        ...current,
        relationships: [
          ...current.relationships,
          {
            actorId: target.id,
            relationship,
            strength: relationship === 'family' ? 72 : relationship === 'rival' ? 58 : 46,
            knownToPlayer: false,
          },
        ].slice(-6),
      }));
    });
  }

  private emitActorTelemetry(
    type: ActorTelemetryEventType,
    actor: Actor,
    reason: string,
    data: Record<string, unknown>,
  ): void {
    if (!this.telemetrySink) {
      return;
    }
    const event: ActorTelemetryEvent = {
      type,
      actorId: actor.id,
      actorName: actor.displayName,
      roomId: actor.presence?.roomId ?? actor.currentRoomId,
      reason,
      data: {
        actorId: actor.id,
        actorName: actor.displayName,
        reason,
        ...data,
      },
    };
    this.telemetrySink(event);
  }

  private emitSystemTelemetry(
    type: 'actor.tick' | 'actor.tick_slow',
    reason: string,
    data: ActorTickMetrics,
  ): void {
    this.telemetrySink?.({ type, reason, data: { ...data } });
  }
}

function isTemporaryEnvironmentGoal(goal: ActorGoal | undefined): boolean {
  return (
    goal?.reason === 'blood-moon-shelter' ||
    goal?.reason === 'storm-shelter' ||
    goal?.reason === 'heat-shelter' ||
    goal?.reason === 'cold-shelter' ||
    goal?.reason?.startsWith('observe-') === true
  );
}

function actorThreatEquals(
  left: ActorTargetThreat | undefined,
  right: ActorTargetThreat | undefined,
): boolean {
  return (
    left === right ||
    (left?.targetActorId === right?.targetActorId &&
      left?.source === right?.source &&
      left?.reason === right?.reason &&
      left?.startedAtRoomNumber === right?.startedAtRoomNumber)
  );
}

function socialRelationshipFor(actorId: string, targetId: string): ActorSocialLink['relationship'] {
  const roll = Math.abs(stableStringHash32(`${actorId}->${targetId}`)) % 5;
  if (roll === 0) return 'family';
  if (roll === 1) return 'rival';
  if (roll === 2) return 'creditor';
  return 'friend';
}

function serviceInteriorRoomIdForResident(
  town: TownStructure,
  resident: TownResident,
  services: ReadonlyMap<string, string | undefined>,
): string | undefined {
  const buildingKind =
    resident.role === 'bartender' ||
    resident.role === 'cardDealer' ||
    (town.modularPlan && resident.role === 'questGiver')
      ? 'tavern'
      : resident.role === 'innkeeper'
        ? 'inn'
        : resident.role === 'civicOfficial'
          ? 'townHall'
          : undefined;
  if (!buildingKind) {
    return undefined;
  }
  return services.get(buildingKind);
}

function applyEventConsequences(
  actor: Actor,
  event: WorldEvent,
  source: ActorMemory['source'],
  victims: readonly Actor[],
): Actor {
  const isTarget = event.targetActorIds.includes(actor.id);
  const isWitness = source === 'witnessed';
  if (event.tags.includes('actor-vs-actor')) {
    return isWitness && event.type === 'enemy-defeated'
      ? { ...actor, mood: shiftMood(actor.mood, { fear: 12, stress: 8 }) }
      : actor;
  }
  const playerOpinion = actor.opinions.player;
  const defensive = event.tags.includes('defensive-violence');
  const faction = actorPrimaryFaction(actor);
  const relations = victims.map((victim) =>
    relationBetweenFactions(faction, actorPrimaryFaction(victim)),
  );
  const alliedVictim =
    relations.some((relation) => relation === 'allied' || relation === 'friendly') ||
    actor.relationships.some(
      (link) =>
        victims.some((victim) => victim.id === link.actorId) &&
        (link.relationship === 'family' ||
          link.relationship === 'friend' ||
          link.relationship === 'spouse'),
    );
  const supportsDefense =
    defensive &&
    !alliedVictim &&
    (relations.length
      ? relations.some((relation) => relation === 'hostile' || relation === 'war')
      : faction !== 'bandits');

  if (event.type === 'enemy-defeated' && isWitness && supportsDefense) {
    return {
      ...actor,
      mood: shiftMood(actor.mood, { trust: 6, fear: -4, stress: -4 }),
      opinions: updateOpinion(actor.opinions, 'player', {
        ...playerOpinion,
        trust: shift(playerOpinion?.trust ?? 0, 8),
        respect: shift(playerOpinion?.respect ?? 0, 8),
      }),
    };
  }

  if (event.type === 'humanoid-eaten') {
    if (isTarget) {
      return {
        ...actor,
        health: actor.health ? { ...actor.health, current: 0, state: 'dead' } : actor.health,
        hostility: 'dead',
        mood: shiftMood(actor.mood, { fear: 20, stress: 20 }),
        flags: { ...actor.flags, eaten: true },
      };
    }
    if (isWitness) {
      if (supportsDefense) {
        const squeamish =
          actor.personality.includes('softhearted') || actor.personality.includes('cowardly');
        return {
          ...actor,
          mood: shiftMood(actor.mood, {
            fear: squeamish ? 8 : -6,
            stress: squeamish ? 6 : -4,
            trust: 8,
          }),
          opinions: updateOpinion(actor.opinions, 'player', {
            ...playerOpinion,
            trust: shift(playerOpinion?.trust ?? 0, 10),
            respect: shift(playerOpinion?.respect ?? 0, 8),
          }),
        };
      }
      if (defensive && !alliedVictim) {
        // A disturbing sight is not a personal grievance or a crime.
        return { ...actor, mood: shiftMood(actor.mood, { fear: 8, stress: 6 }) };
      }
      return {
        ...actor,
        hostility: actor.hostility === 'friendly' ? 'suspicious' : actor.hostility,
        mood: shiftMood(actor.mood, {
          fear: 28,
          stress: 22,
          anger: actor.kind === 'guard' ? 18 : 8,
        }),
        opinions: updateOpinion(actor.opinions, 'player', {
          ...playerOpinion,
          trust: shift(playerOpinion?.trust ?? 0, -18),
          fear: shift(playerOpinion?.fear ?? 0, 28),
          respect: shift(
            playerOpinion?.respect ?? 0,
            actor.personality.includes('violent') ? 8 : -6,
          ),
          resentment: shift(playerOpinion?.resentment ?? 0, actor.kind === 'guard' ? 22 : 10),
        }),
      };
    }
  }

  if (
    isWitness &&
    (event.type === 'town-crime' ||
      (event.type === 'farm-raided' && event.tags.includes('village-crop-theft')))
  ) {
    const hostile = event.severity >= 45 || actor.kind === 'guard';
    return {
      ...actor,
      hostility: hostile ? 'suspicious' : actor.hostility,
      mood: shiftMood(actor.mood, {
        anger: actor.kind === 'guard' ? 22 : 10,
        stress: 18,
        fear: event.tags.includes('witnessed') ? 8 : 0,
      }),
      opinions: updateOpinion(actor.opinions, 'player', {
        ...playerOpinion,
        trust: shift(playerOpinion?.trust ?? 0, -12),
        fear: shift(playerOpinion?.fear ?? 0, 6),
        resentment: shift(playerOpinion?.resentment ?? 0, 14),
      }),
    };
  }

  if (event.type === 'pickpocket' && isTarget) {
    const caught = event.tags.includes('caught') || event.tags.includes('noticed');
    return {
      ...actor,
      hostility: caught && actor.hostility === 'friendly' ? 'suspicious' : actor.hostility,
      mood: shiftMood(actor.mood, { anger: caught ? 16 : 4, stress: caught ? 10 : 4 }),
      opinions: updateOpinion(actor.opinions, 'player', {
        ...playerOpinion,
        trust: shift(playerOpinion?.trust ?? 0, caught ? -16 : -5),
        resentment: shift(playerOpinion?.resentment ?? 0, caught ? 14 : 4),
      }),
    };
  }

  if (event.type === 'relationship-choice' && isTarget && event.tags.includes('gift')) {
    return {
      ...actor,
      mood: shiftMood(actor.mood, { affection: 8, trust: 4, stress: -4 }),
      opinions: updateOpinion(actor.opinions, 'player', {
        ...playerOpinion,
        trust: shift(playerOpinion?.trust ?? 0, 4),
        affection: shift(playerOpinion?.affection ?? 0, 8),
      }),
    };
  }

  if (event.type === 'campaign-event' && isTarget) {
    if (event.tags.includes('handshake')) {
      return {
        ...actor,
        mood: shiftMood(actor.mood, { trust: 4, curiosity: 6 }),
        opinions: updateOpinion(actor.opinions, 'player', {
          ...playerOpinion,
          trust: shift(playerOpinion?.trust ?? 0, 5),
          respect: shift(playerOpinion?.respect ?? 0, 4),
        }),
      };
    }
    if (event.tags.includes('button') && event.tags.includes('wearing')) {
      return {
        ...actor,
        mood: shiftMood(actor.mood, { trust: 6, affection: 4 }),
        opinions: updateOpinion(actor.opinions, 'player', {
          ...playerOpinion,
          trust: shift(playerOpinion?.trust ?? 0, 8),
          respect: shift(playerOpinion?.respect ?? 0, 6),
        }),
      };
    }
    if (event.tags.includes('smear')) {
      const backfired = event.tags.includes('backfired');
      return {
        ...actor,
        mood: shiftMood(actor.mood, { anger: backfired ? 10 : 0, curiosity: 5 }),
        opinions: updateOpinion(actor.opinions, 'player', {
          ...playerOpinion,
          trust: shift(playerOpinion?.trust ?? 0, backfired ? -8 : 2),
          resentment: shift(playerOpinion?.resentment ?? 0, backfired ? 8 : 0),
          respect: shift(playerOpinion?.respect ?? 0, backfired ? -4 : 3),
        }),
      };
    }
    if (event.tags.includes('round')) {
      return {
        ...actor,
        mood: shiftMood(actor.mood, { affection: 5, stress: -4 }),
        opinions: updateOpinion(actor.opinions, 'player', {
          ...playerOpinion,
          affection: shift(playerOpinion?.affection ?? 0, 5),
          trust: shift(playerOpinion?.trust ?? 0, 3),
        }),
      };
    }
  }

  if (event.type === 'animal-hunted' && isWitness && actor.personality.includes('softhearted')) {
    return {
      ...actor,
      mood: shiftMood(actor.mood, { grief: 10, stress: 6 }),
    };
  }

  return actor;
}

function shiftMood(mood: ActorMood, delta: Partial<ActorMood>): ActorMood {
  return {
    fear: shift(mood.fear, delta.fear ?? 0),
    anger: shift(mood.anger, delta.anger ?? 0),
    trust: shift(mood.trust, delta.trust ?? 0),
    affection: shift(mood.affection, delta.affection ?? 0),
    greed: shift(mood.greed, delta.greed ?? 0),
    hunger: shift(mood.hunger, delta.hunger ?? 0),
    curiosity: shift(mood.curiosity, delta.curiosity ?? 0),
    grief: shift(mood.grief, delta.grief ?? 0),
    stress: shift(mood.stress, delta.stress ?? 0),
  };
}

function updateOpinion(
  opinions: Record<string, ActorOpinion>,
  targetId: string,
  next: Partial<ActorOpinion>,
): Record<string, ActorOpinion> {
  const current = opinions[targetId];
  return {
    ...opinions,
    [targetId]: {
      targetId,
      trust: current?.trust ?? 0,
      fear: current?.fear ?? 0,
      respect: current?.respect ?? 0,
      affection: current?.affection ?? 0,
      resentment: current?.resentment ?? 0,
      attraction: current?.attraction ?? 0,
      debt: current?.debt ?? 0,
      ...next,
    },
  };
}

function shift(value: number, delta: number): number {
  return Math.max(-100, Math.min(100, Math.round(value + delta)));
}

function withLooseHumanoidRole<T extends { id: string; name: string; x: number; y: number }>(
  profile: T,
  role: TownResidentRole,
): T & { role: TownResidentRole } {
  return { ...profile, role };
}

function addMemory(actor: Actor, memory: ActorMemory): ActorMemory[] {
  const cap = actor.thickness === 'thick' ? 40 : actor.thickness === 'medium' ? 20 : 6;
  const existing = actor.memory.filter((item) => item.id !== memory.id);
  return [...existing, memory].slice(-cap);
}
