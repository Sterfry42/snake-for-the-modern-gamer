import { Quest } from '../quest.js';
import type { QuestRuntime } from '../quest.js';

/**
 * Quest: visit the market row and stand beneath the Needle.
 * Two flags are written when the player enters rooms holding those structures:
 * 'seattle.marketsVisited' and 'seattle.needlesSeen'.
 */
class EmeraldSoundTouristQuest extends Quest {
  constructor() {
    super(
      'emerald-sound-tourist',
      'Postcard Tour',
      'Visit the market and stand beneath the Needle',
    );
  }

  override isCompleted(runtime: QuestRuntime): boolean {
    const markets = Number(runtime.getFlag<number>('seattle.marketsVisited') ?? 0);
    const needles = Number(runtime.getFlag<number>('seattle.needlesSeen') ?? 0);
    return markets >= 1 && needles >= 1;
  }

  override onReward(runtime: QuestRuntime): void {
    runtime.addScore(40);
    runtime.addItem('grunge-45', 1);
  }
}

export default new EmeraldSoundTouristQuest();
