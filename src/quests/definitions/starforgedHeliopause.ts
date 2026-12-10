import { Quest, type QuestRuntime } from '../quest.js';
class StarforgedHeliopauseQuest extends Quest {
  override readonly encounterOnly = true;
  constructor() {
    super('starforged-heliopause', 'Starforged Heliopause', 'Find and touch the marked Heliopause Artifact.');
  }
  override isCompleted(_runtime: QuestRuntime): boolean { return false; }
}
export default new StarforgedHeliopauseQuest();
