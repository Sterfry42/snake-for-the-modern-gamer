import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { ARTIFACT_DEFINITIONS } from '../../artifacts/artifacts.js';
import archaeologyQuests from '../../quests/definitions/archaeologyQuests.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import bigCatcher from '../../quests/definitions/bigCatcher.js';
import rareCollector from '../../quests/definitions/rareCollector.js';
import legendaryHunter from '../../quests/definitions/legendaryHunter.js';
import { SnakeGame } from '../snakeGame.js';

describe('quest progress from real gameplay reward transactions', () => {
  it('reads fish catches through the real per-player runtime instead of a mocked journal', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    const roomId = game.getCurrentRoom().id;
    expect(bigCatcher.isCompleted(game)).toBe(false);
    game.recordFishingCatch(roomId, {
      typeId: 'blue-marlin',
      biomeId: 'sunken-ocean',
      rarity: 'legendary',
      weight: 5.2,
    });
    expect(bigCatcher.isCompleted(game)).toBe(true);
    expect(legendaryHunter.isCompleted(game)).toBe(false);
    game.recordFishingCatch(roomId, {
      typeId: 'dragon-carp',
      biomeId: 'jade-peak-province',
      rarity: 'legendary',
      weight: 8,
    });
    game.recordFishingCatch(roomId, {
      typeId: 'golden-koi',
      biomeId: 'jade-peak-province',
      rarity: 'rare',
      weight: 2,
    });
    expect(legendaryHunter.isCompleted(game)).toBe(true);
    expect(rareCollector.isCompleted(game)).toBe(true);
    expect(game.getQuestSubtasks(bigCatcher.id).join(' ')).toContain('1/1');
  });

  it('credits distinct excavation artifacts and not duplicate payouts', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    const quest = archaeologyQuests.find((entry) => entry.id === 'archaeology.museum-curator')!;
    const artifacts = ARTIFACT_DEFINITIONS.slice(0, 2).map((artifact) => artifact.id);
    const reward = { apples: {}, equipment: {}, supplies: {}, score: 0, artifacts };
    expect(quest.isCompleted(game)).toBe(false);
    expect(game.applyArchaeologyRewards(reward).artifactCount).toBe(2);
    expect(quest.isCompleted(game)).toBe(true);
    expect(game.getQuestSubtasks(quest.id).join(' ')).toContain('2/2');
    expect(game.applyArchaeologyRewards(reward).artifactCount).toBe(0);
    expect(game.getFlag('archaeology:artifactsRecovered')).toBe(2);
  });
});
