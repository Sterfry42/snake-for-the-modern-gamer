import { describe, it, expect } from 'vitest';
import { ActorRegistry } from '../actorRegistry.js';
import { frontierProps } from '../../ui/spriteRecipes/frontierPropRecipe.js';
import type { Actor } from '../actorTypes.js';

/**
 * The historical tier: a corpse keeps its identity, its remains, its
 * presence, and its social links, but its schedules, memories, opinions,
 * goals, and combat state go to the pyre — and the registry, the save
 * snapshot, and restored legacy saves all converge on that one compressed
 * shape. The wise old snake remembers the dead, not their grocery lists.
 */

function makeFatLivingBandit(overrides: Partial<Actor> = {}): Actor {
  return {
    id: 'frontier-party:bandit-1',
    kind: 'enemy',
    role: 'bandit',
    species: 'human',
    thickness: 'thin',
    displayName: 'Bandit Brute',
    factionId: 'bandits',
    townId: 'frontier-camp',
    currentRoomId: '0,0,0',
    knownToPlayer: true,
    personality: ['petty', 'cynical'],
    mood: {
      fear: 0,
      anger: 40,
      trust: 10,
      affection: 0,
      greed: 60,
      hunger: 30,
      curiosity: 20,
      grief: 0,
      stress: 25,
    },
    needs: {
      food: 50,
      safety: 50,
      money: 50,
      social: 50,
      rest: 50,
      duty: 50,
      curiosity: 50,
      revenge: 50,
      faith: 0,
      status: 50,
    },
    opinions: {
      player: {
        targetId: 'player',
        trust: 5,
        fear: 20,
        respect: 0,
        affection: 0,
        resentment: 30,
        attraction: 0,
        debt: 0,
      },
    },
    relationships: [{ actorId: 'frontier-party:sister-1', relationship: 'family', strength: 80 }],
    memory: Array.from({ length: 50 }, (_, i) => ({
      id: `memory:${i}`,
      type: 'combat',
      summary: `Event ${i} — the bandit remembers being annoyed`,
      source: 'personal' as const,
      intensity: i,
      roomId: '0,0,0',
      tags: ['banditry'],
      createdAtRoomNumber: i,
    })),
    health: { current: 8, max: 10, state: 'healthy' },
    hostility: 'hostile',
    inventory: { gold: 7, bread: 2 },
    presence: { roomId: '0,0,0', position: { x: 3, y: 4 }, materialized: true },
    schedule: { policyId: 'bandit-patrol' },
    goal: { kind: 'sleep', priority: 5 },
    combat: { armed: true, ranged: false, melee: true, canBeEatenWhenHostile: false },
    brainId: 'thief',
    soul: { secret: 'the bandit was once a baker', revealed: {} },
    lore: {
      scale: 'local',
      knowsAboutKing: false,
      officialVersionBelief: 50,
      bitternessTowardKing: 10,
      revealedLoreIds: [],
    },
    focus: 30,
    flags: { source: 'enemy', enemyId: 'bandit-1' },
    createdAtRoomNumber: 100,
    lastSeenRoomNumber: 120,
    ...overrides,
  };
}

function killActor(registry: ActorRegistry, actorId: string): Actor | undefined {
  return registry.update(actorId, (actor) => ({
    ...actor,
    health: { current: 0, max: actor.health?.max ?? 1, state: 'dead' },
    hostility: 'dead',
  }));
}

function makeLegacyFatCorpse(): Actor {
  const fat = makeFatLivingBandit();
  return {
    ...fat,
    health: { current: 0, max: 10, state: 'dead' },
    hostility: 'dead',
    remains: { kind: 'body', score: 6, inventory: { gold: 7, bread: 2 } },
    inventory: {},
  };
}

describe('actor history compaction', () => {
  it('compresses a fresh corpse at the moment of death', () => {
    const registry = new ActorRegistry();
    registry.upsert(makeFatLivingBandit());
    const corpse = killActor(registry, 'frontier-party:bandit-1');

    expect(corpse).toBeDefined();
    // The historical baggage is ash.
    expect(corpse?.memory).toEqual([]);
    expect(corpse?.opinions).toEqual({});
    expect(corpse?.personality).toEqual([]);
    expect(corpse?.schedule).toBeUndefined();
    expect(corpse?.goal).toBeUndefined();
    expect(corpse?.goalStack).toBeUndefined();
    expect(corpse?.scheduleGoal).toBeUndefined();
    expect(corpse?.activity).toBeUndefined();
    expect(corpse?.speech).toBeUndefined();
    expect(corpse?.combat).toBeUndefined();
    expect(corpse?.brainId).toBeUndefined();
    expect(corpse?.soul).toBeUndefined();
    expect(corpse?.lore).toBeUndefined();
    expect(corpse?.focus).toBeUndefined();
    expect(corpse?.playerHostility).toBeUndefined();
    expect(corpse?.targetedThreat).toBeUndefined();
    // Identity, remains, presence, links, and markers survive.
    expect(corpse?.displayName).toBe('Bandit Brute');
    expect(corpse?.species).toBe('human');
    expect(corpse?.role).toBe('bandit');
    expect(corpse?.kind).toBe('enemy');
    expect(corpse?.factionId).toBe('bandits');
    expect(corpse?.townId).toBe('frontier-camp');
    expect(corpse?.knownToPlayer).toBe(true);
    expect(corpse?.flags.source).toBe('enemy');
    expect(corpse?.presence).toEqual({
      roomId: '0,0,0',
      position: { x: 3, y: 4 },
      materialized: true,
      stationary: true,
    });
    expect(corpse?.health).toEqual({ current: 0, max: 10, state: 'dead' });
    expect(corpse?.hostility).toBe('dead');
    // The loot snapshot was copied before compression stripped the inventory.
    expect(corpse?.remains).toEqual({ kind: 'body', score: 6, inventory: { gold: 7, bread: 2 } });
    expect(corpse?.inventory).toEqual({});
    // Ally burials read social links off the corpse — they must survive.
    expect(corpse?.relationships).toEqual([
      { actorId: 'frontier-party:sister-1', relationship: 'family', strength: 80 },
    ]);
  });

  it('ships dead actors compressed and living actors full in save data', () => {
    const registry = new ActorRegistry();
    registry.upsert(makeFatLivingBandit());
    registry.upsert(
      makeFatLivingBandit({
        id: 'snake-1',
        species: 'snake',
        kind: 'enemy',
        knownToPlayer: false,
        thickness: 'medium',
        relationships: [],
        flags: { source: 'enemy', enemyId: 'snake-1' },
      }),
    );
    killActor(registry, 'frontier-party:bandit-1');
    killActor(registry, 'snake-1');

    const saved = registry.toSaveData();
    // The corpse compressed at death; the dead snake tombstone compresses
    // here, at the save boundary.
    expect(saved.actors['frontier-party:bandit-1']?.memory).toEqual([]);
    expect(saved.actors['snake-1']?.memory).toEqual([]);
    expect(saved.actors['snake-1']?.combat).toBeUndefined();
    expect(saved.deadActorIds).toContain('frontier-party:bandit-1');
    expect(saved.deadActorIds).toContain('snake-1');
    expect(saved.knownActorIds).toContain('frontier-party:bandit-1');
  });

  it('normalizes legacy full-shape corpses on load', () => {
    const registry = new ActorRegistry();
    registry.loadSaveData({
      version: 1,
      actors: { 'frontier-party:bandit-1': makeLegacyFatCorpse() },
      knownActorIds: ['frontier-party:bandit-1'],
      promotedActorIds: [],
      deadActorIds: ['frontier-party:bandit-1'],
    });

    const restored = registry.get('frontier-party:bandit-1');
    expect(restored?.memory).toEqual([]);
    expect(restored?.opinions).toEqual({});
    expect(restored?.personality).toEqual([]);
    expect(restored?.schedule).toBeUndefined();
    expect(restored?.combat).toBeUndefined();
    // The remains and the links still carry through normalization.
    expect(restored?.remains).toEqual({ kind: 'body', score: 6, inventory: { gold: 7, bread: 2 } });
    expect(restored?.relationships).toHaveLength(1);
    expect(restored?.knownToPlayer).toBe(true);
    expect(restored?.displayName).toBe('Bandit Brute');
  });

  it('keeps every corpse consumer field readable after compression', () => {
    const registry = new ActorRegistry();
    registry.upsert(makeFatLivingBandit());
    const corpse = killActor(registry, 'frontier-party:bandit-1')!;

    // frontierProps (the render layer) reads remains, presence, and the
    // visual identity; the interaction menu reads displayName and remains.
    const props = frontierProps([corpse]);
    expect(props).toHaveLength(1);
    expect(props[0]).toMatchObject({
      id: 'remains:frontier-party:bandit-1',
      kind: 'body',
      x: 3,
      y: 4,
      hasLoot: true,
    });
    expect(props[0]?.identity).toEqual({
      id: 'frontier-party:bandit-1',
      species: 'human',
      factionId: 'bandits',
      role: 'bandit',
    });
    expect(corpse.displayName).toBe('Bandit Brute');
    expect(corpse.remains?.score).toBe(6);
    expect(Object.keys(corpse.remains?.inventory ?? {})).toHaveLength(2);
  });

  it('makes the saved corpse measurably smaller than its full shape', () => {
    const registry = new ActorRegistry();
    registry.upsert(makeFatLivingBandit());
    const corpse = killActor(registry, 'frontier-party:bandit-1')!;
    const uncompressed = {
      ...makeFatLivingBandit(),
      health: { current: 0, max: 10, state: 'dead' },
      hostility: 'dead',
      remains: corpse.remains,
      inventory: {},
      presence: corpse.presence,
    };
    expect(JSON.stringify(corpse).length).toBeLessThan(JSON.stringify(uncompressed).length);
  });

  it('still prunes disposable dead actors after compaction', () => {
    const registry = new ActorRegistry();
    registry.upsert(
      makeFatLivingBandit({
        id: 'snake-2',
        species: 'snake',
        kind: 'enemy',
        knownToPlayer: false,
        thickness: 'thin',
        relationships: [],
        flags: { source: 'enemy', enemyId: 'snake-2' },
      }),
    );
    killActor(registry, 'snake-2');

    // A thin, unknown, remains-less enemy corpse is disposable kindling.
    expect(registry.pruneDisposableDeadActors()).toBe(1);
    expect(registry.get('snake-2')).toBeUndefined();
  });
});
