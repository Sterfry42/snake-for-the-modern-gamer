import { MICHAELMAS_APPLE_TARGET, MICHAELMAS_QUEST_ID } from '../../world/michaelmas.js';
import { CountingQuest } from './countingQuest.js';

/**
 * The Michaelmas Feast — offered only on the first day of autumn, when the
 * harvest comes in. Eat the feast's apples and the table is blessed with
 * compost for the coming season. (The wise old snake once ate 999 apples
 * in one sitting; five is a respectable start.)
 */
export default new CountingQuest(
  MICHAELMAS_QUEST_ID,
  'The Michaelmas Feast',
  `Michaelmas is here — the feast of St Michael. Eat ${MICHAELMAS_APPLE_TARGET} apples for the harvest table.`,
  'applesEaten',
  MICHAELMAS_APPLE_TARGET,
  (runtime) => {
    runtime.addScore(75);
    runtime.addItem('farm-compost', 3);
  },
);
