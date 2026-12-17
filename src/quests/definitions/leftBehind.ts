import { Quest, type QuestRuntime } from '../quest.js';
import { copy, questId } from '../../cult/church.js';
class LeftBehind extends Quest {
  override readonly encounterOnly = true;
  constructor() {
    super(questId, copy('quest'), copy('description'));
  }
  isCompleted(runtime: QuestRuntime) {
    return runtime.getFlag('cult.disciple') === true;
  }
}
export default new LeftBehind();
