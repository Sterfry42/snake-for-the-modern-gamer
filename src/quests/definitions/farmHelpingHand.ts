import { Quest, type QuestRuntime } from '../quest.js';

export const FARM_HELP_ID = 'farm-helping-hand';
export const FARM_HELP_FLAG = 'farm.quest.help';
export interface FarmHelpState {
  roomId: string;
  seedItemId: string;
  plots: Array<{ x: number; y: number; planted?: boolean; watered?: boolean }>;
}

class FarmHelpingHandQuest extends Quest {
  constructor() {
    super(FARM_HELP_ID, 'A Helping Hand', 'Plant and water three crops in the village fields.');
  }
  override isCompleted(runtime: QuestRuntime): boolean {
    const state = runtime.getFlag<FarmHelpState>(FARM_HELP_FLAG);
    return Boolean(
      state && state.plots.length === 3 && state.plots.every((p) => p.planted && p.watered),
    );
  }
  override onReward(runtime: QuestRuntime): void {
    runtime.addScore(30);
    runtime.addItem('farm-hoe', 1);
    const state = runtime.getFlag<FarmHelpState>(FARM_HELP_FLAG);
    if (state) runtime.addItem(state.seedItemId, 3);
  }
}
export default new FarmHelpingHandQuest();
