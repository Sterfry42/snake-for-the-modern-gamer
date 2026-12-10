import { Quest, type QuestRuntime } from '../quest.js';

class FirstSpellQuest extends Quest {
  constructor() {
    super(
      'magic-first-spell',
      'A Little Experimental Magic',
      'Learn your first spell from a tome or wizard.',
    );
  }
  override isCompleted(runtime: QuestRuntime): boolean {
    return (runtime.getFlag<string[]>('arcane.spellbook.known') ?? []).length > 0;
  }
  override onReward(runtime: QuestRuntime): void {
    runtime.addScore(30);
    runtime.addItem('mana-crystal', 1);
  }
}
export default new FirstSpellQuest();
