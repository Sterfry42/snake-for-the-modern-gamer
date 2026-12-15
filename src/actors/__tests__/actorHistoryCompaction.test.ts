import { describe, it, expect } from 'vitest';
import { ActorRegistry } from '../actorRegistry.js';
import { frontierProps } from '../../ui/spriteRecipes/frontierPropRecipe.js';
import type { Actor } from '../actorTypes.js';

/**
 * The historical tier: a corpse keeps its identity, its remains, its
 * presence, and its social links, but its schedules, memories, opinions,
 * goals, and combat state go to the pyre at the save boundary — where a
 * nemesis owed a resurrection is exempt and ships whole. The registry
 * keeps a fresh corpse whole until then. The wise old snake remembers the
 * dead, not their grocery lists.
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
  it('keeps a fresh corpse whole at death and compresses it at the save boundary', () => {
    const registry = new ActorRegistry();
    registry.upsert(makeFatLivingBandit());
    const corpse = killActor(registry, 'frontier-party:bandit-1');

    expect(corpse).toBeDefined();
    // The death markers and the loot snapshot land immediately...
    expect(corpse?.health).toEqual({ current: 0, max: 10, state: 'dead' });
    expect(corpse?.hostility).toBe('dead');
    expect(corpse?.remains).toEqual({ kind: 'body', score: 6, inventory: { gold: 7, bread: 2 } });
    expect(corpse?.inventory).toEqual({});
    expect(corpse?.goal).toBeUndefined();
    expect(corpse?.goalStack).toBeUndefined();
    expect(corpse?.scheduleGoal).toBeUndefined();
    expect(corpse?.speech).toBeUndefined();
    expect(corpse?.presence).toEqual({
      roomId: '0,0,0',
      position: { x: 3, y: 4 },
      materialized: true,
      stationary: true,
    });
    // ...but the living state stays whole until the save boundary decides:
    // a nemesis owed a resurrection may still need its memories, and the
    // pending flag does not exist yet at the moment of death.
    expect(corpse?.memory).toHaveLength(50);
    expect(corpse?.opinions.player?.resentment).toBe(30);
    expect(corpse?.personality).toEqual(['petty', 'cynical']);
    expect(corpse?.schedule).toEqual({ policyId: 'bandit-patrol' });
    expect(corpse?.combat).toBeDefined();
    expect(corpse?.brainId).toBe('thief');
    expect(corpse?.soul).toEqual({ secret: 'the bandit was once a baker', revealed: {} });
    expect(corpse?.lore).toBeDefined();
    // Ally burials read social links off the corpse — they survive.
    expect(corpse?.relationships).toEqual([
      { actorId: 'frontier-party:sister-1', relationship: 'family', strength: 80 },
    ]);

    // The save boundary is where the historical baggage goes to the pyre.
    const saved = registry.toSaveData().actors['frontier-party:bandit-1'];
    expect(saved?.memory).toEqual([]);
    expect(saved?.opinions).toEqual({});
    expect(saved?.personality).toEqual([]);
    expect(saved?.schedule).toBeUndefined();
    expect(saved?.combat).toBeUndefined();
    expect(saved?.brainId).toBeUndefined();
    expect(saved?.soul).toBeUndefined();
    expect(saved?.lore).toBeUndefined();
    expect(saved?.focus).toBeUndefined();
    // Identity, remains, presence, links, and markers survive compression.
    expect(saved?.displayName).toBe('Bandit Brute');
    expect(saved?.species).toBe('human');
    expect(saved?.role).toBe('bandit');
    expect(saved?.kind).toBe('enemy');
    expect(saved?.factionId).toBe('bandits');
    expect(saved?.townId).toBe('frontier-camp');
    expect(saved?.knownToPlayer).toBe(true);
    expect(saved?.flags.source).toBe('enemy');
    expect(saved?.remains).toEqual({ kind: 'body', score: 6, inventory: { gold: 7, bread: 2 } });
    expect(saved?.relationships).toEqual([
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
    // Both corpses — bandit and snake tombstone — compress here, at the
    // save boundary; neither is exempt.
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
    killActor(registry, 'frontier-party:bandit-1');
    const whole = registry.get('frontier-party:bandit-1')!;
    const saved = registry.toSaveData().actors['frontier-party:bandit-1']!;
    expect(JSON.stringify(saved).length).toBeLessThan(JSON.stringify(whole).length);
  });

  it('exempts a nemesis awaiting resurrection so it returns whole', () => {
    const registry = new ActorRegistry();
    registry.upsert(makeFatLivingBandit());
    killActor(registry, 'frontier-party:bandit-1');
    // Eaten: the remains branch clears remains, presence, goals, and loot.
    const eaten = registry.update('frontier-party:bandit-1', (actor) => ({
      ...actor,
      flags: { ...actor.flags, eaten: true, dead: true },
    }));
    expect(eaten?.remains).toBeUndefined();
    expect(eaten?.presence).toBeUndefined();
    // The nemesis pipeline marks the consumed bandit pending resurrection.
    const pending = registry.update('frontier-party:bandit-1', (actor) => ({
      ...actor,
      thickness: 'medium',
      flags: { ...actor.flags, nemesisResurrectionPending: true },
    }));
    expect(pending?.flags.nemesisResurrectionPending).toBe(true);

    // The save boundary must not strip what resurrection rebuilds from.
    const loaded = new ActorRegistry();
    loaded.loadSaveData(registry.toSaveData());
    const restored = loaded.get('frontier-party:bandit-1');
    expect(restored?.memory).toHaveLength(50);
    expect(restored?.personality).toEqual(['petty', 'cynical']);
    expect(restored?.brainId).toBe('thief');
    expect(restored?.soul).toEqual({ secret: 'the bandit was once a baker', revealed: {} });

    const revived = loaded.resurrectConsumedActor('frontier-party:bandit-1');
    expect(revived?.displayName).toBe('Bandit Brute');
    expect(revived?.health).toEqual({ current: 10, max: 10, state: 'healthy' });
    expect(revived?.hostility).toBe('neutral');
    // The nemesis returns with its history intact — it remembers the snake.
    expect(revived?.memory).toHaveLength(50);
    expect(revived?.opinions.player?.resentment).toBe(30);
    expect(revived?.brainId).toBe('thief');
    expect(revived?.flags.nemesisResurrected).toBe(true);
    // One resurrection per nemesis — fuhgeddaboudit, no seconds.
    expect(loaded.resurrectConsumedActor('frontier-party:bandit-1')).toBeUndefined();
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
