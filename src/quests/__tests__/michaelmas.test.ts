import { describe, expect, it } from 'vitest';
import michaelmasFeast from '../definitions/michaelmas.js';
import { MICHAELMAS_APPLE_TARGET, MICHAELMAS_QUEST_ID } from '../../world/michaelmas.js';
import { questCategory, isGenericQuestOffer } from '../questOfferPolicy.js';
import type { QuestRuntime } from '../quest.js';

function fakeRuntime(flags: Record<string, unknown>): QuestRuntime & {
  flags: Record<string, unknown>;
  score: number;
  items: Array<[string, number]>;
} {
  const state = { flags, score: 0, items: [] as Array<[string, number]> };
  return {
    get flags() {
      return state.flags;
    },
    get score() {
      return state.score;
    },
    get items() {
      return state.items;
    },
    getSnakeLength: () => 1,
    getScore: () => state.score,
    addScore: (amount: number) => {
      state.score += amount;
    },
    addItem: (itemId: string, count = 1) => {
      state.items.push([itemId, count]);
    },
    addCosmeticReward: () => undefined,
    getFlag: <T>(key: string) => state.flags[key] as T | undefined,
    setFlag: (key: string, value: unknown) => {
      state.flags[key] = value;
    },
  };
}

describe('michaelmas-feast quest', () => {
  it('completes only after five apples eaten since acceptance', () => {
    const runtime = fakeRuntime({ applesEaten: 2 });
    michaelmasFeast.onAccept(runtime);
    expect(michaelmasFeast.isCompleted(runtime)).toBe(false);
    runtime.setFlag('applesEaten', 6);
    expect(michaelmasFeast.isCompleted(runtime)).toBe(false);
    runtime.setFlag('applesEaten', 7);
    expect(michaelmasFeast.isCompleted(runtime)).toBe(true);
  });

  it('rewards 75 score and three compost', () => {
    const runtime = fakeRuntime({ applesEaten: 5 });
    michaelmasFeast.onReward(runtime);
    expect(runtime.score).toBe(75);
    expect(runtime.items).toEqual([['farm-compost', 3]]);
  });

  it('is a context-only Festival quest, never a random generic offer', () => {
    expect(michaelmasFeast.id).toBe(MICHAELMAS_QUEST_ID);
    expect(MICHAELMAS_APPLE_TARGET).toBe(5);
    expect(questCategory(MICHAELMAS_QUEST_ID)).toBe('Festival');
    expect(isGenericQuestOffer(MICHAELMAS_QUEST_ID)).toBe(false);
  });
});
