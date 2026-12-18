import { describe, expect, it } from 'vitest';
import { createBaseActor } from '../actorFactory.js';
import { getActorActivityProp, getActorSleepMarker } from '../actorActivityProps.js';
import { selectActorEnvironmentReaction, selectActorRadiantBark } from '../actorEnvironment.js';
import { findActorGridPath } from '../actorNavigation.js';
import { chooseShareableMemory, decideActorBrain } from '../actorBrains.js';
import {
  ActorOccupancyResolver,
  actorsAreAdjacent,
  createActorPresence,
  findFactionConflictGoals,
  inferActorActivity,
  selectScheduleGoal,
} from '../actorPresence.js';
import { ActorRegistry } from '../actorRegistry.js';
import type { Actor } from '../actorTypes.js';
import type { AtmosphereState } from '../../world/atmosphereTypes.js';

describe('actor presence simulation', () => {
  it('compresses disposable dead enemies to tombstones without resurrecting them after load', () => {
    const registry = new ActorRegistry();
    const args = { enemyId: 'enemy:disposable', roomId: '0,0,0', currentHearts: 0 };
    const dead = registry.ensureEnemyActor(args);
    expect(registry.pruneDisposableDeadActors()).toBe(1);
    expect(registry.get(dead.id)).toBeUndefined();
    const saved = registry.toSaveData();
    expect(saved.deadActorIds).toContain(dead.id);
    expect(saved.actors[dead.id]).toBeUndefined();
    const restored = new ActorRegistry();
    restored.loadSaveData(saved);
    expect(restored.ensureEnemyActor({ ...args, currentHearts: 3 }).health?.state).toBe('dead');
    expect(restored.getSize()).toBe(0);
    const named = registry.ensureEnemyActor({ ...args, enemyId: 'enemy:named' });
    registry.update(named.id, (current) => ({ ...current, knownToPlayer: true }));
    expect(registry.pruneDisposableDeadActors()).toBe(0);
    expect(registry.get(named.id)).toBeDefined();
  });
  it('updates actor work indexes through updates, death, removal, and save hydration', () => {
    const registry = new ActorRegistry();
    const source = actor('actor:worker', 'hearthbound-remnant');
    source.speech = { text: 'Hello', expiresAtMs: 100 };
    source.goal = { kind: 'travelToRoom', roomId: '1,0,0', priority: 1 };
    source.flags.sleepInterrupted = true;
    registry.upsert(source);
    expect(registry.getForWork('speech')).toHaveLength(1);
    expect(registry.getForWork('travel')).toHaveLength(1);
    expect(registry.getForWork('sleep-interruption')).toHaveLength(1);
    expect(registry.getActiveCount()).toBe(1);
    registry.update(source.id, (current) => ({ ...current, speech: undefined, hostility: 'dead' }));
    expect(registry.getForWork('speech')).toHaveLength(0);
    expect(registry.getForWork('travel')).toHaveLength(0);
    expect(registry.getActiveCount()).toBe(0);
    const loaded = new ActorRegistry();
    loaded.loadSaveData(registry.toSaveData());
    expect(loaded.getForWork('sleep-interruption')).toHaveLength(1);
    loaded.remove(source.id);
    expect(loaded.getForWork('sleep-interruption')).toHaveLength(0);
    expect(loaded.getSize()).toBe(0);
  });
  it('prevents two materialized actors from reserving the same tile', () => {
    const resolver = new ActorOccupancyResolver([
      { id: 'actor:a', position: { x: 2, y: 2 }, blocksMovement: true },
      { id: 'actor:b', position: { x: 4, y: 2 }, blocksMovement: true },
    ]);

    const first = resolver.resolveMove({
      actorId: 'actor:a',
      current: { x: 2, y: 2 },
      preferredDirections: [{ x: 1, y: 0 }],
      canStandAt: () => true,
    });
    const second = resolver.resolveMove({
      actorId: 'actor:b',
      current: { x: 4, y: 2 },
      preferredDirections: [{ x: -1, y: 0 }],
      canStandAt: () => true,
    });

    expect(first.to).toEqual({ x: 3, y: 2 });
    expect(second.to).toEqual({ x: 4, y: 2 });
  });

  it('treats adjacent social actors as talking instead of stacking on the target', () => {
    const source = actor('actor:source', 'hearthbound-remnant');
    const target = actor('actor:target', 'hearthbound-remnant');
    source.presence = createActorPresence({ roomId: '0,0,0', position: { x: 3, y: 3 } });
    target.presence = createActorPresence({ roomId: '0,0,0', position: { x: 4, y: 3 } });

    const activity = inferActorActivity({
      actor: source,
      decision: {
        kind: 'approachSocialLink',
        preferredDirections: [{ x: 1, y: 0 }],
        moveCooldown: 1,
        targetActorId: target.id,
      },
      targetAdjacent: actorsAreAdjacent(source.presence, target.presence),
    });

    expect(activity.kind).toBe('talking');
    expect(activity.targetActorId).toBe(target.id);
  });

  it('creates faction attack goals when hostile factions share a room', () => {
    const goblin = actor('actor:goblin', 'goblin-camps');
    const bandit = actor('actor:bandit', 'bandits');
    goblin.currentRoomId = '0,0,0';
    bandit.currentRoomId = '0,0,0';
    goblin.role = 'guard';
    bandit.role = 'bandit';
    goblin.presence = createActorPresence({ roomId: '0,0,0', position: { x: 2, y: 2 } });
    bandit.presence = createActorPresence({ roomId: '0,0,0', position: { x: 4, y: 2 } });

    const updates = findFactionConflictGoals([goblin, bandit]);

    expect(updates.map((update) => update.actorId)).toEqual(['actor:goblin', 'actor:bandit']);
    expect(updates[0]?.goal.kind).toBe('attackActor');
    expect(updates[0]?.activity.kind).toBe('combat-ranged');
    expect(updates[0]?.threat).toMatchObject({
      targetActorId: 'actor:bandit',
      reason: 'faction-conflict',
      source: 'faction',
    });
  });

  it('requires bandits to acquire a nearby target before interrupting travel', () => {
    const bandit = actor('actor:bandit-aware', 'bandits');
    bandit.role = 'bandit';
    bandit.presence = createActorPresence({ roomId: '0,0,0', position: { x: 2, y: 2 } });
    const fisher = actor('actor:fisher-aware', 'hearthbound-remnant');
    fisher.role = 'fisher';
    fisher.presence = createActorPresence({ roomId: '0,0,0', position: { x: 7, y: 2 } });
    expect(findFactionConflictGoals([bandit, fisher], () => false)).toEqual([]);
    expect(findFactionConflictGoals([bandit, fisher], () => true)[0]?.goal.targetActorId).toBe(
      fisher.id,
    );
    fisher.presence.position = { x: 20, y: 2 };
    expect(findFactionConflictGoals([bandit, fisher], () => true)).toEqual([]);
  });

  it('allows eyewitnesses to gossip about autonomous faction violence', () => {
    const witness = actor('actor:witness', 'hearthbound-remnant');
    witness.memory = [
      {
        id: 'memory:autonomous-defeat',
        type: 'enemy-defeated',
        summary: 'A bandit defeated a guard.',
        source: 'witnessed',
        intensity: 42,
        tags: ['combat', 'actor-vs-actor', 'faction'],
      },
    ];
    expect(chooseShareableMemory(witness)?.id).toBe('memory:autonomous-defeat');
  });

  it('keeps ActorRegistry room lookups indexed as actors move and disappear', () => {
    const registry = new ActorRegistry();
    const merchant = registry.upsert(actor('actor:merchant', 'hearthbound-remnant'));

    expect(registry.getByRoom('0,0,0').map((entry) => entry.id)).toEqual([merchant.id]);

    registry.setPresence(
      merchant.id,
      createActorPresence({ roomId: '1,0,0', position: { x: 4, y: 4 } }),
    );

    expect(registry.getByRoom('0,0,0')).toEqual([]);
    expect(registry.getByRoom('1,0,0').map((entry) => entry.id)).toEqual([merchant.id]);

    registry.remove(merchant.id);

    expect(registry.getByRoom('1,0,0')).toEqual([]);
  });

  it('selects day and night schedule goals without moving actors directly', () => {
    const merchant = actor('actor:merchant', 'hearthbound-remnant');
    merchant.role = 'shopkeeper';
    merchant.homeRoomId = 'home-room';
    merchant.workRoomId = 'work-room';

    expect(selectScheduleGoal(merchant, { roomNumber: 12, dayPhase: 'day' })).toMatchObject({
      kind: 'work',
      roomId: 'work-room',
    });
    expect(selectScheduleGoal(merchant, { roomNumber: 23, dayPhase: 'night' })).toMatchObject({
      kind: 'sleep',
      roomId: 'home-room',
    });
    expect(selectScheduleGoal(merchant, { roomNumber: 1, dayPhase: 'night' })).toMatchObject({
      kind: 'sleep',
      roomId: 'home-room',
    });
    expect(selectScheduleGoal(merchant, 23)).toMatchObject({
      kind: 'work',
      roomId: 'work-room',
    });
  });

  it('resolves content-authored routines without assuming a town role', () => {
    const rabbit = actor('actor:rabbit', 'wildlife.prey');
    rabbit.role = 'animalPrey';
    rabbit.schedule = {
      policyId: 'rabbit',
      routines: {
        day: { behavior: 'forage', goalKind: 'wander', priority: 8, roomTarget: 'current' },
        night: { behavior: 'hide', goalKind: 'sleep', priority: 18, roomTarget: 'current' },
      },
    };

    expect(selectScheduleGoal(rabbit, { roomNumber: 1, dayPhase: 'day' })).toMatchObject({
      kind: 'wander',
      roomId: rabbit.currentRoomId,
      reason: 'schedule:forage',
    });
    expect(selectScheduleGoal(rabbit, { roomNumber: 1, dayPhase: 'night' })).toMatchObject({
      kind: 'sleep',
      reason: 'schedule:hide',
    });
  });

  it('reacts to exposed storm weather by sheltering civilians without forcing mass speech', () => {
    const resident = actor('actor:resident', 'hearthbound-remnant');
    resident.homeRoomId = 'home-room';

    const reaction = selectActorEnvironmentReaction(resident, {
      roomNumber: 12,
      atmosphere: atmosphere({ dayPhase: 'dusk', globalWeather: 'storm' }),
      sheltered: false,
      effects: ['storm-charged'],
    });

    expect(reaction?.goal).toMatchObject({
      kind: 'goHome',
      roomId: 'home-room',
      reason: 'storm-shelter',
    });
    expect(reaction?.activity?.kind).toBe('sheltering');
    expect(reaction?.speech).toBeUndefined();
  });

  it('reacts to night differently for guards than ordinary residents', () => {
    const guard = actor('actor:guard', 'hearthbound-remnant');
    guard.role = 'guard';
    const resident = actor('actor:resident', 'hearthbound-remnant');

    const context = {
      roomNumber: 22,
      atmosphere: atmosphere({ dayPhase: 'night', globalWeather: 'clear' }),
      sheltered: false,
      effects: ['night-active'] as const,
    };

    expect(selectActorEnvironmentReaction(guard, context)?.needsDelta?.duty).toBeGreaterThan(0);
    expect(selectActorEnvironmentReaction(resident, context)?.needsDelta?.rest).toBeGreaterThan(0);
  });

  it('selects radiant barks separately from direct environment reactions', () => {
    const resident = actor('actor:barker', 'hearthbound-remnant');
    resident.flags.radiantBarkChance = 1;

    const bark = selectActorRadiantBark(resident, {
      roomNumber: 12,
      atmosphere: atmosphere({ dayPhase: 'dawn', globalWeather: 'clear' }),
      nowMs: 500,
      random: randomSequence(0, 0, 0.99),
    });

    expect(bark).toMatchObject({
      category: 'ambient',
      text: 'Dawn makes everybody look innocent.',
      baseText: 'Dawn makes everybody look innocent.',
      createdAtMs: 500,
    });
    expect(bark?.expiresAtMs).toBeGreaterThan(2_000);
  });

  it('selects civic-aware radiant barks for active local elections and player mayors', () => {
    const resident = actor('actor:civic-barker', 'hearthbound-remnant');
    resident.flags.radiantBarkChance = 1;
    resident.memory = [
      {
        id: 'memory:civic:button',
        type: 'town-gossip',
        summary: 'The resident accepted a campaign button.',
        tags: ['civic', 'campaign', 'button'],
        intensity: 12,
        createdAtRoomNumber: 4,
        source: 'heard',
      },
    ];

    const campaignBark = selectActorRadiantBark(resident, {
      roomNumber: 12,
      atmosphere: atmosphere({ dayPhase: 'day', globalWeather: 'clear' }),
      nowMs: 500,
      civic: {
        townId: 'eastmere',
        townName: 'Eastmere',
        currentMayorName: 'Mayor Jenkins',
        tags: ['active-election'],
      },
      random: randomSequence(0, 0.34),
    });
    const mayorBark = selectActorRadiantBark(resident, {
      roomNumber: 12,
      atmosphere: atmosphere({ dayPhase: 'dawn', globalWeather: 'clear' }),
      nowMs: 500,
      civic: {
        townId: 'eastmere',
        townName: 'Eastmere',
        currentMayorName: 'Snake',
        tags: ['player-mayor'],
      },
      random: () => 0,
    });

    expect(campaignBark?.text).toContain('button');
    expect(mayorBark?.text).toContain('Morning, Mayor');
  });

  it('queries materialized room membership from actor presence rather than authored room', () => {
    const registry = new ActorRegistry();
    const resident = actor('actor:alice', 'hearthbound-remnant');
    resident.currentRoomId = 'market-square';
    resident.presence = createActorPresence({
      roomId: 'back-alley',
      position: { x: 4, y: 5 },
    });

    registry.upsert(resident);

    expect(registry.getByRoom('market-square')).toEqual([]);
    expect(registry.getByRoom('back-alley').map((entry) => entry.id)).toEqual(['actor:alice']);
  });

  it('lets stationary actors choose adjacent bonded social behavior instead of holding early', () => {
    const guard = actor('actor:guard', 'hearthbound-remnant');
    guard.role = 'gateGuard';
    guard.relationships = [{ actorId: 'actor:sibling', relationship: 'family', strength: 90 }];
    const decision = decideActorBrain({
      actor: guard,
      body: {
        relationshipId: 'guard',
        actorId: guard.id,
        position: { x: 5, y: 5 },
        anchor: { x: 5, y: 5 },
        stationary: true,
        wanderRadius: 0,
      },
      threats: [],
      socialTargets: [
        {
          actorId: 'actor:sibling',
          position: { x: 6, y: 5 },
          relationship: 'family',
          strength: 90,
        },
      ],
      random: () => 0,
    });

    expect(decision.kind).toBe('approachSocialLink');
    expect(decision.preferredDirections).toEqual([{ x: 0, y: 0 }]);
  });

  it('keeps permanent-duty guards assigned to their post at night', () => {
    const guard = actor('actor:gate', 'hearthbound-remnant');
    guard.role = 'gateGuard';
    guard.schedule = {
      permanentDuty: true,
      fixedPostRoomId: 'gate-room',
      fixedPostPosition: { x: 2, y: 8 },
    };

    expect(selectScheduleGoal(guard, { roomNumber: 23, dayPhase: 'night' })).toMatchObject({
      kind: 'defendArea',
      roomId: 'gate-room',
      targetPosition: { x: 2, y: 8 },
      reason: 'permanent-duty-schedule',
    });
  });

  it('checks blocked tiles only once per path search and skips empty destinations', () => {
    const checked = new Set<string>();
    const canStandAt = ({ x, y }: { x: number; y: number }) => {
      const key = `${x},${y}`;
      expect(checked.has(key)).toBe(false);
      checked.add(key);
      return x >= 0 && y >= 0 && x <= 2 && y <= 2 && key !== '1,1';
    };
    const start = { x: 0, y: 0 };
    expect(findActorGridPath({ start, goals: [], canStandAt })).toBeNull();
    expect(checked.size).toBe(0);
    const route = findActorGridPath({ start, goals: [{ x: 2, y: 2 }], canStandAt });
    expect(route?.directions).toHaveLength(4);
    expect(checked.has('1,1')).toBe(true);
  });

  it('finds a distant room goal within the ordinary search budget', () => {
    const route = findActorGridPath({
      start: { x: 1, y: 1 },
      goals: [{ x: 30, y: 20 }],
      canStandAt: ({ x, y }) => x >= 0 && y >= 0 && x < 32 && y < 24,
    });
    expect(route?.directions).toHaveLength(48);
  });

  it('does not show ranged combat solely because a bandit is hostile to the player', () => {
    const bandit = actor('actor:bandit-idle', 'bandits');
    bandit.hostility = 'hostile';
    bandit.goal = { kind: 'wander', priority: 10, roomId: '0,0,0' };
    expect(inferActorActivity({ actor: bandit }).kind).toBe('idle');
  });

  it('finds a reusable grid path around blocking tiles', () => {
    const blocked = new Set(['1,0', '1,1']);
    const path = findActorGridPath({
      start: { x: 0, y: 0 },
      goals: [{ x: 2, y: 0 }],
      canStandAt: (position) =>
        position.x >= 0 &&
        position.y >= 0 &&
        position.x <= 3 &&
        position.y <= 3 &&
        !blocked.has(`${position.x},${position.y}`),
    });

    expect(path?.path[path.path.length - 1]).toEqual({ x: 2, y: 0 });
    expect(path?.path.some((position) => blocked.has(`${position.x},${position.y}`))).toBe(false);
    expect(path!.path.length).toBeGreaterThan(3);
  });

  it('selects real activity props from canonical actor activity', () => {
    const merchant = actor('actor:merchant', 'hearthbound-remnant');
    merchant.activity = { kind: 'merchant', source: 'schedule' };

    const prop = getActorActivityProp(merchant);

    expect(prop).toMatchObject({
      kind: 'merchant-bag',
      anchor: 'bottom-right',
      maxTileWidth: 0.5,
      maxTileHeight: 0.5,
    });

    merchant.activity = { kind: 'sleeping', source: 'schedule' };
    expect(getActorActivityProp(merchant)).toBeNull();
    expect(getActorSleepMarker(merchant)).toMatchObject({
      kind: 'sleep-zzz',
      anchor: 'above-head',
      label: 'Sleeping',
    });
  });
});

function actor(id: string, factionId: string): Actor {
  return createBaseActor({
    id,
    kind: 'civilian',
    role: 'resident',
    species: factionId === 'goblin-camps' ? 'goblin' : 'human',
    thickness: 'medium',
    displayName: id,
    factionId,
    currentRoomId: '0,0,0',
    health: { current: 3, max: 3, state: 'healthy' },
    combat: {
      armed: true,
      ranged: true,
      melee: true,
      canBeEatenWhenHostile: true,
    },
    hostility: 'neutral',
  });
}

function randomSequence(...values: number[]): () => number {
  let index = 0;
  return () => values[index++] ?? values[values.length - 1] ?? 0;
}

function atmosphere(
  overrides: Partial<Pick<AtmosphereState, 'dayPhase' | 'globalWeather'>>,
): AtmosphereState {
  return {
    worldDay: 0,
    season: 'spring',
    dayPhase: overrides.dayPhase ?? 'day',
    phaseProgress: 0,
    globalWeather: overrides.globalWeather ?? 'clear',
    weatherIntensity: 0.9,
    remainingWeatherPhaseTicks: 2,
    weatherSeed: 1,
    weatherTransitionProgress: 1,
    skyEvent: {
      current: 'none',
      remainingPhaseTicks: 0,
      intensity: 0,
      seed: 1,
    },
  };
}
