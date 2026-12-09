import { Quest, type QuestRuntime } from '../quest.js';
import {
  FISHING_DERBY_FLAG,
  FISHING_DERBY_QUEST_ID,
  type FishingDerby,
} from '../../fishing/fishingDerby.js';

class FishingDerbyQuest extends Quest {
  override readonly encounterOnly = true;

  constructor() {
    super(
      FISHING_DERBY_QUEST_ID,
      'The Riverside Derby',
      'Catch more fish than the other anglers in three minutes.',
    );
  }

  override isCompleted(runtime: QuestRuntime): boolean {
    return runtime.getFlag<FishingDerby>(FISHING_DERBY_FLAG)?.result === 'won';
  }

  override onReward(runtime: QuestRuntime): void {
    runtime.addScore(250);
  }
}

export default new FishingDerbyQuest();
