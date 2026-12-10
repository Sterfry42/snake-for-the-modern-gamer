import { Quest } from '../quest.js';
import type { QuestRuntime } from '../quest.js';

class FurnisherQuest extends Quest {
  constructor() {
    super('buy-2-upgrades', 'Furnisher', 'Install a home upgrade using the house decoration menu.');
  }

  override isCompleted(runtime: QuestRuntime): boolean {
    return Number(runtime.getFlag<number>('house.itemsPurchased') ?? 0) >= 1;
  }

  override onReward(runtime: QuestRuntime): void {
    runtime.addScore(20);
  }
}

export default new FurnisherQuest();
