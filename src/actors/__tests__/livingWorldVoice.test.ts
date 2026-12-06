import { describe, expect, it } from 'vitest';
import { stableStringHashPositive } from '../../core/math.js';
import { i18n } from '../../i18n/i18nManager.js';
import { createActorFromEnemy } from '../actorFactory.js';
import type { Actor } from '../actorTypes.js';
import { applyActorVoiceStyle } from '../voice/actorVoiceStyle.js';
import { selectVoiceCandidate } from '../voice/voiceSelection.js';
import {
  LIVING_WORLD_VOICE,
  livingWorldAmbientLines,
} from '../voice/voicePacks/livingWorldVoice.js';

function expressiveActor(): Actor {
  const id = Array.from({ length: 100 }, (_, index) => `expressive-test-${index}`).find(
    (candidate) => stableStringHashPositive(candidate + ':voice') % 100 >= 30,
  );
  if (!id) throw new Error('Expected expressive test identity');
  return {
    ...createActorFromEnemy({ enemyId: id, roomId: '1,0,0', encounterKind: 'rival-snake' }),
    id,
    species: 'human',
    hostility: 'friendly',
    personality: ['kind'],
  };
}

describe('shared living-world voice selection', () => {
  it('preserves priority, recent-line avoidance and opt-in expansion', () => {
    const choices = [
      { id: 'critical', score: 100 },
      { id: 'ordinary', score: 15 },
      { id: 'alternate', score: 75 },
    ];
    const options = {
      key: (entry: (typeof choices)[number]) => entry.id,
      score: (entry: (typeof choices)[number]) => entry.score,
      random: () => 0,
    };
    expect(selectVoiceCandidate(choices, { ...options, recent: ['critical'] })?.id).toBe(
      'critical',
    );
    expect(
      selectVoiceCandidate(choices, { ...options, recent: ['critical'], expandFreshBy: 40 })?.id,
    ).toBe('alternate');
    expect(selectVoiceCandidate([], options)).toBeUndefined();
  });

  it('offers village-specific ambient lines only when the actor is in that type of village', () => {
    const actor = expressiveActor();
    const fishing = LIVING_WORLD_VOICE.find((entry) => entry.id === 'living-village-fishing-1');
    expect(fishing).toBeDefined();
    if (!fishing) throw new Error('Expected fishing content');
    expect(livingWorldAmbientLines(actor, 'fishing')).toContain(fishing.text);
    expect(livingWorldAmbientLines(actor, 'farming')).not.toContain(fishing.text);
    expect(livingWorldAmbientLines(actor)).not.toContain(fishing.text);
  });

  it('uses the same nickname across conversations and translates it without rerolling identity', () => {
    const actor = expressiveActor();
    const previous = i18n.getCurrentLanguage();
    try {
      i18n.setLanguage('en');
      const first = applyActorVoiceStyle(actor, 'Hello.', () => 0);
      const second = applyActorVoiceStyle(actor, 'Goodbye.', () => 0);
      expect(first.replace('Hello.', '')).toBe(second.replace('Goodbye.', ''));
      expect(first).not.toBe('Hello.');
      const index = stableStringHashPositive(actor.id + ':nickname') % 3;
      for (const language of ['es', 'fr']) {
        i18n.setLanguage(language);
        const localized = i18n.getActorVoice(`nickname-folksy-${index}`, 'line');
        expect(localized).toBeTruthy();
        expect(applyActorVoiceStyle(actor, 'Test.', () => 0)).toBe(`${localized} Test.`);
        for (const entry of LIVING_WORLD_VOICE)
          expect(i18n.getActorVoice(entry.id, 'line')).toBeTruthy();
        for (const style of ['folksy', 'dramatic', 'goblin', 'sharp', 'nervous']) {
          for (let i = 0; i < 9; i++)
            expect(i18n.getActorVoice(`mannerism-${style}-${i}`, 'line')).toBeTruthy();
          for (let i = 0; i < 3; i++)
            expect(i18n.getActorVoice(`nickname-${style}-${i}`, 'line')).toBeTruthy();
        }
      }
    } finally {
      i18n.setLanguage(previous);
    }
  });
});
