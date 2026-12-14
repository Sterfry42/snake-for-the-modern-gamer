import { describe, expect, it } from 'vitest';
import { QuestController } from '../questController.js';
import { Quest, type QuestRuntime } from '../../quests/quest.js';
import { QuestRegistry } from '../../quests/questRegistry.js';

class RecoveryQuest extends Quest {
  isCompleted(): boolean {
    return false;
  }
}

describe('quest acceptance recovery', () => {
  it('retains the offer and baseline after a failed initializer, allowing retry', () => {
    const registry = new QuestRegistry();
    const quest = new RecoveryQuest('recovery-test', 'Recovery', 'Retry safely');
    registry.register(quest);
    const controller = new QuestController(registry);
    const baseline = { previous: 17 };
    const flags = new Map<string, unknown>([['quest.baseline.recovery-test', baseline]]);
    let fail = true;
    const runtime: QuestRuntime = {
      getSnakeLength: () => 3,
      getScore: () => 0,
      addScore: () => {},
      addItem: () => {},
      addCosmeticReward: () => {},
      getFlag: <T = unknown>(key: string) => flags.get(key) as T | undefined,
      setFlag: (key, value) => {
        flags.set(key, value);
      },
      onQuestAcceptedFromGiver: () => {
        if (fail) throw new Error('initializer failed');
      },
    };
    expect(controller.offerSpecificQuestById(quest.id, runtime, '0,0,0')).toBe(quest);
    expect(() => controller.acceptOffered(runtime)).toThrow('initializer failed');
    expect(controller.getOffered()).toBe(quest);
    expect(controller.getAcceptedIds()).toEqual([]);
    expect(controller.getActive()).toEqual([]);
    expect(flags.get('quest.baseline.recovery-test')).toEqual(baseline);
    fail = false;
    expect(controller.acceptOffered(runtime)).toBe(quest);
    expect(controller.getAcceptedIds()).toEqual([quest.id]);
    expect(controller.getActive()).toEqual([quest]);
    expect(controller.getOffered()).toBeNull();
  });
});
