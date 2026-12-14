import { describe, expect, it } from 'vitest';
import { npcGivenName, NPC_NAME_POOLS, persistentPartyName } from '../../npcs/npcNames.js';
import { actorEmergencyLine, isBanditAggressor } from '../actorSpeech.js';
import { createBaseActor } from '../actorFactory.js';
import type { ActorMemory } from '../actorTypes.js';
import {
  conversationHistoryPatch,
  hasVoiceMemory,
  selectDiverseVoice,
  selectVoiceCandidate,
  voiceTextKey,
} from './voiceSelection.js';
import { getEligibleActorVoiceEntries, selectActorConversation } from './voiceSelector.js';
import type { ActorConversationContext } from './voiceTypes.js';

function randomFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function context(): ActorConversationContext {
  return {
    actor: createBaseActor({
      id: 'dialogue-depth:resident',
      kind: 'civilian',
      role: 'resident',
      species: 'human',
      thickness: 'medium',
      displayName: 'Marnie Receipt',
      personality: ['kind', 'practical'],
    }),
    bucket: 'talk',
    biomeId: 'verdigris-basin',
    dangerLevel: 2,
    playerHealth: 3,
    playerMaxHealth: 3,
    snakeLength: 12,
    roomsVisited: 20,
    flags: {},
    recentEvents: [],
    rumors: [],
    factionEvents: [],
    random: randomFrom(23),
  };
}

describe('NPC dialogue depth', () => {
  it('keeps occupation names and meaningful epithets distinct from role suffixes', () => {
    expect(NPC_NAME_POOLS.merchant).toContain('Marnie Receipt');
    expect(npcGivenName('Vera the Hunter')).toBe('Vera');
    expect(npcGivenName('Vell the Undated')).toBe('Vell the Undated');
    expect(npcGivenName('Nix the Kindly')).toBe('Nix the Kindly');
    expect(npcGivenName('Marnie Receipt')).toBe('Marnie Receipt');
  });

  it('migrates numbered party names deterministically without touching personal names', () => {
    expect(persistentPartyName('raid:1', 'Bandit 1')).not.toBe('Bandit 1');
    expect(persistentPartyName('raid:1', 'Bandit 1')).toBe(
      persistentPartyName('raid:1', 'Approaching Raider 1'),
    );
    expect(persistentPartyName('raid:1', 'Edgar Crowley')).toBe('Edgar Crowley');
  });

  it('uses urgent speech for a civilian in danger without changing player hostility', () => {
    const actor = context().actor;
    expect(actorEmergencyLine(actor, false, 'en')).toBeUndefined();
    expect(actorEmergencyLine(actor, true, 'en')).toContain('Look out');
    expect(actorEmergencyLine(actor, true, 'es')).toContain('Cuidado');
    expect(actorEmergencyLine({ ...actor, hostility: 'hostile' }, true, 'en')).toBeUndefined();
  });

  it('allows hostile bandit targeting without a combat shell but rejects surrendered and retaliating actors', () => {
    const bandit = { ...context().actor, role: 'bandit' as const, hostility: 'hostile' as const };
    expect(isBanditAggressor(bandit)).toBe(true);
    expect(isBanditAggressor({ ...bandit, hostility: 'surrendering' })).toBe(false);
    expect(isBanditAggressor({ ...bandit, flags: { playerInitiatedCombat: true } })).toBe(false);
    expect(isBanditAggressor({ ...bandit, role: 'resident' })).toBe(false);
  });

  it('only matches moral condemnation to a nondefensive memory', () => {
    const ctx = context();
    ctx.actor = {
      ...ctx.actor,
      role: 'guard',
      memory: [
        {
          id: 'defense',
          type: 'humanoid-eaten',
          summary: 'Raider stopped.',
          source: 'witnessed',
          intensity: 65,
          tags: ['humanoid', 'eaten', 'raid', 'defensive-violence'],
        },
      ],
    };
    expect(
      getEligibleActorVoiceEntries(ctx).some(
        (entry) => entry.id === 'talk-memory-humanoid-eaten-guard',
      ),
    ).toBe(false);
    expect(
      getEligibleActorVoiceEntries(ctx).some(
        (entry) => entry.id === 'talk-memory-defensive-eating',
      ),
    ).toBe(true);
    ctx.actor.memory.push({
      id: 'crime',
      type: 'humanoid-eaten',
      summary: 'Innocent attacked.',
      source: 'witnessed',
      intensity: 65,
      tags: ['humanoid', 'eaten', 'unjustified-violence'],
    });
    expect(
      getEligibleActorVoiceEntries(ctx).some(
        (entry) => entry.id === 'talk-memory-humanoid-eaten-guard',
      ),
    ).toBe(true);
  });

  it('keeps a weaker eligible topic reachable despite a large priority gap', () => {
    const choices = [
      { topic: 'civic', text: 'Good morning, Mayor.', score: 650 },
      { topic: 'folklore', text: 'Before the rooms, there were snakes.', score: 20 },
      { topic: 'ordinary', text: 'How are you?', score: 1 },
    ];
    const random = randomFrom(42);
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const result = selectDiverseVoice(choices, {
        group: (line) => line.topic,
        text: (line) => line.text,
        score: (line) => line.score,
        random,
      });
      if (result) seen.add(result.topic);
    }
    expect(seen.size).toBe(3);
  });

  it('does not grant duplicate line IDs extra tickets or bypass a text cooldown', () => {
    const choices = [
      { topic: 'ordinary', text: 'Same joke.', score: 100 },
      { topic: 'ordinary', text: '  Same   joke. ', score: 100 },
      { topic: 'ordinary', text: 'Something new.', score: 1 },
    ];
    const result = selectDiverseVoice(choices, {
      group: (line) => line.topic,
      text: (line) => line.text,
      score: (line) => line.score,
      recent: [voiceTextKey('Same joke.')],
      random: () => 0,
    });
    expect(result?.text).toBe('Something new.');
  });

  it('rotates urgent lines between different NPCs when an eligible alternative exists', () => {
    const choices = [
      { text: 'Same line.', score: 100 },
      { text: 'Other line.', score: 93 },
    ];
    expect(
      selectVoiceCandidate(choices, {
        key: (line) => voiceTextKey(line.text),
        score: (line) => line.score,
        globalRecent: ['same line.'],
        expandFreshBy: 12,
        random: () => 0,
      }),
    ).toBe(choices[1]);
  });

  it('normalizes and scores each eligible candidate at most once per lottery', () => {
    const choices = Array.from({ length: 100 }, (_, index) => ({
      topic: 'ordinary',
      text: `Line ${index}`,
      score: index,
    }));
    let textCalls = 0;
    let scoreCalls = 0;
    const selected = selectDiverseVoice(choices, {
      group: (line) => line.topic,
      text: (line) => {
        textCalls++;
        return line.text;
      },
      score: (line) => {
        scoreCalls++;
        return line.score;
      },
      recent: [voiceTextKey('Line 0')],
      random: () => 0,
    });
    expect(selected).toBe(choices[99]);
    expect(textCalls).toBe(100);
    expect(scoreCalls).toBe(99);
  });

  it('requires the same, non-expired memory for source, event and tags', () => {
    const memories: ActorMemory[] = [
      {
        id: 'heard-crash',
        type: 'vehicle-crashed',
        summary: 'A crash was heard.',
        source: 'heard',
        intensity: 20,
        tags: ['vehicle'],
      },
      {
        id: 'witnessed-harvest',
        type: 'crop-harvested',
        summary: 'A crop was harvested.',
        source: 'witnessed',
        intensity: 20,
        tags: ['farm'],
      },
    ];
    expect(
      hasVoiceMemory(memories, {
        worldEventTypes: ['vehicle-crashed'],
        memorySources: ['witnessed'],
      }),
    ).toBe(false);
    expect(
      hasVoiceMemory(memories, {
        worldEventTypes: ['vehicle-crashed'],
        memorySources: ['heard'],
        memoryTags: ['vehicle'],
      }),
    ).toBe(true);
    expect(
      hasVoiceMemory(
        [{ ...memories[0]!, expiresAtRoomNumber: 10 }],
        { worldEventTypes: ['vehicle-crashed'] },
        20,
      ),
    ).toBe(false);
  });

  it('gates farmer introductions by local archetype and remembered introduction', () => {
    const ctx = context();
    const farmerId = 'depth-intro-farmer';
    expect(getEligibleActorVoiceEntries(ctx).some((line) => line.id === farmerId)).toBe(false);
    ctx.villageArchetype = 'farming';
    expect(getEligibleActorVoiceEntries(ctx).some((line) => line.id === farmerId)).toBe(true);
    const first = selectActorConversation(ctx);
    Object.assign(ctx.flags, conversationHistoryPatch(ctx.flags, ctx.actor.id, first));
    expect(
      getEligibleActorVoiceEntries(ctx).some((line) => line.tags.includes('introduction')),
    ).toBe(false);
  });

  it('uses actual activity and personal knowledge rather than invented observations', () => {
    const ctx = context();
    const eligible = (id: string) =>
      getEligibleActorVoiceEntries(ctx).some((line) => line.id === id);
    expect(eligible('depth-activity-fish')).toBe(false);
    expect(eligible('depth-event-crash')).toBe(false);
    ctx.actor.activity = { kind: 'fishing', source: 'schedule' };
    ctx.actor.memory = [
      {
        id: 'crash',
        type: 'vehicle-crashed',
        summary: 'A vehicle crashed.',
        source: 'heard',
        intensity: 40,
        tags: ['vehicle'],
      },
    ];
    expect(eligible('depth-activity-fish')).toBe(true);
    expect(eligible('depth-event-crash')).toBe(false);
    expect(eligible('depth-event-crash-heard')).toBe(true);
  });

  it('acknowledges mayor status, then surfaces ordinary topics over repeated conversations', () => {
    const ctx = context();
    ctx.town = { id: 'eastmere', name: 'Eastmere' };
    ctx.civic = {
      townId: 'eastmere',
      townName: 'Eastmere',
      currentMayorName: 'Snake',
      tags: ['player-mayor'],
    };
    const results = [];
    for (let i = 0; i < 50; i++) {
      const result = selectActorConversation(ctx);
      results.push(result);
      Object.assign(ctx.flags, conversationHistoryPatch(ctx.flags, ctx.actor.id, result));
    }
    expect(results[0]?.tags).toContain('mayor');
    expect(results.filter((line) => line.topic !== 'talk.local.civic').length).toBeGreaterThan(20);
    expect(new Set(results.map((line) => line.line)).size).toBeGreaterThan(10);
    expect(results.slice(1).every((line) => !line.tags.includes('introduction'))).toBe(true);
    expect((ctx.flags['actor.conversation.globalRecent'] as string[]).length).toBeLessThanOrEqual(
      24,
    );
  });
});
