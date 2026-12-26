import { Quest } from '../quest.js';
import type { QuestRuntime } from '../quest.js';

/**
 * Quest: catch 3 fish in the Emerald Sound.
 * The salmon do not care about the million onlookers; you are allowed to.
 */
class EmeraldSoundSalmonQuest extends Quest {
  constructor() {
    super('emerald-sound-salmon', 'The Great Run', 'Catch 3 fish in the Emerald Sound');
  }

  override isCompleted(runtime: QuestRuntime): boolean {
    const journal = runtime.getCatchJournal?.();
    if (!journal) return false;
    const entries = journal.getEntries().filter((entry) => entry.biomeId === 'emerald-sound');
    return entries.length >= 3;
  }

  override onReward(runtime: QuestRuntime): void {
    runtime.addScore(30);
    runtime.addItem('grilled-salmon', 1);
  }
}

export default new EmeraldSoundSalmonQuest();
