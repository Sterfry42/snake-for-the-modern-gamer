import { Quest } from '../quest.js';
import type { QuestRuntime } from '../quest.js';

/**
 * Quest: land a rare or legendary catch in the Emerald Sound.
 * Black cod flex quietly; the pod makes the point at full volume.
 */
class EmeraldSoundRareCatchQuest extends Quest {
  constructor() {
    super('emerald-sound-rare-catch', 'Killer Whale', 'Land a rare catch in the Emerald Sound');
  }

  override isCompleted(runtime: QuestRuntime): boolean {
    const journal = runtime.getCatchJournal?.();
    if (!journal) return false;
    const entries = journal.getEntries();
    return entries.some(
      (entry) =>
        entry.biomeId === 'emerald-sound' &&
        (entry.rarity === 'rare' || entry.rarity === 'legendary'),
    );
  }

  override onReward(runtime: QuestRuntime): void {
    runtime.addScore(50);
    runtime.addItem('rain-umbrella', 1);
  }
}

export default new EmeraldSoundRareCatchQuest();
