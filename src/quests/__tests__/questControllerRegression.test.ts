import { describe, expect, it, vi } from 'vitest';
import { Quest, type QuestRuntime } from '../quest.js';
import { QuestRegistry } from '../questRegistry.js';
import { QuestController } from '../../systems/questController.js';

class CounterQuest extends Quest {
  constructor(id: string) {
    super(id, id, 'Collect three apples.');
  }
  protected override baselineKeys(): readonly string[] {
    return ['applesEaten'];
  }
  override isCompleted(runtime: QuestRuntime): boolean {
    return this.progressSinceAccept(runtime, 'applesEaten') >= 3;
  }
}

function fixture(maxActiveQuests = 2) {
  const flags = new Map<string, unknown>([['applesEaten', 0]]);
  const runtime: QuestRuntime = {
    getSnakeLength: () => 3,
    getScore: () => 0,
    addScore: vi.fn(),
    addItem: vi.fn(),
    addCosmeticReward: vi.fn(),
    getFlag: <T>(key: string) => flags.get(key) as T | undefined,
    setFlag: (key, value) => flags.set(key, value),
  };
  const registry = new QuestRegistry();
  const first = new CounterQuest('first');
  const second = new CounterQuest('second');
  registry.register(first);
  registry.register(second);
  const controller = new QuestController(registry, { maxActiveQuests });
  return { controller, runtime, first, second };
}

describe('quest controller acceptance and restore', () => {
  it('previews available work without reserving a quest, then revalidates the assignment', () => {
    const { controller, runtime, first, second } = fixture();
    const roomId = '1,1,0';
    expect(controller.hasQuestForGiver(roomId, runtime, (quest) => quest.id === first.id)).toBe(
      true,
    );
    expect(controller.getOffered()).toBeNull();
    expect(controller.getQuestForGiver(roomId, runtime, (quest) => quest.id === first.id)).toEqual({
      quest: first,
      state: 'available',
    });
    expect(controller.getQuestForGiver(roomId, runtime, (quest) => quest.id === second.id)).toEqual(
      {
        quest: second,
        state: 'available',
      },
    );
    expect(controller.getOffered()).toBe(second);
  });

  it('offers an already satisfied objective and rewards it exactly once on acceptance', () => {
    const { controller, runtime, first } = fixture();
    const completed = vi.spyOn(first, 'isCompleted').mockReturnValue(true);
    const reward = vi.spyOn(first, 'onReward');
    try {
      expect(controller.offerSpecificQuestById('first', runtime)).toBe(first);
      expect(controller.acceptOffered(runtime)).toBe(first);
      expect(controller.getCompletedIds()).toEqual(['first']);
      expect(controller.getActive()).toEqual([]);
      expect(controller.offerSpecificQuestById('first', runtime)).toBeNull();
      expect(reward).toHaveBeenCalledTimes(1);
    } finally {
      completed.mockRestore();
      reward.mockRestore();
    }
  });

  it('baselines new counting quests even if lifetime progress exceeds the target', () => {
    const { controller, runtime, first } = fixture();
    runtime.setFlag('applesEaten', 12);
    expect(controller.acceptSpecificQuestById('first', runtime)).toBe(first);
    expect(controller.getActive()).toEqual([first]);
    runtime.setFlag('applesEaten', 14);
    expect(controller.handleCompletions(runtime)).toEqual([]);
    runtime.setFlag('applesEaten', 15);
    expect(controller.handleCompletions(runtime)).toEqual([first]);
  });
  it('preserves counting quest baseline across save restoration', () => {
    const { controller, runtime, first } = fixture();
    expect(controller.acceptSpecificQuestById('first', runtime, '1,1,0')).toBe(first);
    runtime.setFlag('applesEaten', 2);
    const save = {
      active: controller.getActive().map((q) => q.id),
      accepted: controller.getAcceptedIds(),
      completed: controller.getCompletedIds(),
    };
    controller.restoreQuestIds(save, runtime);
    runtime.setFlag('applesEaten', 3);
    expect(controller.handleCompletions(runtime)).toEqual([first]);
  });

  it('preserves a pending giver offer through a board cycle and failed renewal', () => {
    const { runtime, first } = fixture();
    const bounty = new CounterQuest('eat-5-apples');
    const registry = new QuestRegistry();
    registry.register(first);
    registry.register(bounty);
    const board = new QuestController(registry);
    board.offerSpecificQuestById(first.id, runtime, 'town');
    expect(board.acceptBoardBounty(bounty.id, runtime, 2)).toBe(bounty);
    expect(board.getOffered()).toBe(first);
    runtime.setFlag('applesEaten', 3);
    board.handleCompletions(runtime);
    const fail = vi.spyOn(bounty, 'onAccept').mockImplementationOnce(() => {
      throw new Error('failed renewal');
    });
    expect(() => board.acceptBoardBounty(bounty.id, runtime, 3)).toThrow('failed renewal');
    fail.mockRestore();
    expect(board.getCompletedIds()).toContain(bounty.id);
    expect(board.getBoardBounties(runtime, 3)).toEqual([bounty]);
    expect(board.acceptOffered(runtime)).toBe(first);
  });

  it('drops a pending offer resolved by an external story event', () => {
    const { controller, runtime, first, second } = fixture();
    controller.offerSpecificQuestById(first.id, runtime);
    controller.completeQuestById(first.id, runtime);
    expect(controller.acceptOffered(runtime)).toBeNull();
    controller.offerSpecificQuestById(second.id, runtime);
    controller.failQuestById(second.id);
    expect(controller.acceptOffered(runtime)).toBeNull();
    expect(controller.getActive()).toEqual([]);
  });

  it('respects giver requirements and frees immediately completed starter slots', () => {
    const { runtime, first, second } = fixture();
    const registry = new QuestRegistry();
    registry.register(first);
    registry.register(second);
    registry.register(new CounterQuest('alchemy-basics'));
    registry.register(new CounterQuest('local'));
    runtime.requiresQuestGiver = (id) => id === 'local';
    vi.spyOn(first, 'isCompleted').mockReturnValue(true);
    const controller = new QuestController(registry, {
      initialQuestIds: [first.id],
      initialQuestCount: 4,
      maxActiveQuests: 2,
      rng: () => 0.99,
    });
    controller.reset(runtime);
    expect(controller.getCompletedIds()).toEqual([first.id]);
    expect(controller.getActive()).toEqual([second]);
  });

  it('reissues a completed board bounty only on a later day with fresh progress', () => {
    const { controller, runtime } = fixture();
    const bounty = new CounterQuest('eat-5-apples');
    const registry = new QuestRegistry();
    registry.register(bounty);
    const board = new QuestController(registry, { maxActiveQuests: 1, initialQuestCount: 0 });
    expect(board.acceptBoardBounty(bounty.id, runtime, 2)).toBe(bounty);
    expect(board.acceptBoardBounty(bounty.id, runtime, 2)).toBeNull();
    runtime.setFlag('applesEaten', 3);
    expect(board.handleCompletions(runtime)).toEqual([bounty]);
    expect(board.getBoardBounties(runtime, 2)).toEqual([]);
    expect(board.getBoardBounties(runtime, 3)).toEqual([bounty]);
    expect(board.acceptBoardBounty(bounty.id, runtime, 3)).toBe(bounty);
    expect(board.getCompletedIds()).toEqual([]);
    expect(board.handleCompletions(runtime)).toEqual([]);
    runtime.setFlag('applesEaten', 6);
    expect(board.handleCompletions(runtime)).toEqual([bounty]);
    expect(runtime.getFlag('quest.bounty.count.' + bounty.id)).toBe(2);
    expect(controller.getActive()).toEqual([]);
  });

  it('revalidates the giver context before accepting a stale offer', () => {
    const { controller, runtime, first } = fixture();
    let available = true;
    runtime.canOfferQuestFromGiver = () => available;
    expect(controller.offerSpecificQuestById(first.id, runtime, '1,1,0')).toBe(first);
    available = false;
    expect(controller.acceptOffered(runtime)).toBeNull();
    expect(controller.getActive()).toEqual([]);
    expect(controller.getAcceptedIds()).toEqual([]);
  });
  it('allows required progression to enter a full optional journal', () => {
    const { controller, runtime, first, second } = fixture(1);
    expect(controller.acceptSpecificQuestById('first', runtime)).toBe(first);
    expect(controller.offerSpecificQuestById('second', runtime)).toBe(second);
    expect(controller.acceptOffered(runtime, true)).toBe(second);
    expect(controller.getActive()).toEqual([first, second]);
  });

  it('never silently accepts a quest that cannot enter the active list', () => {
    const { controller, runtime, first, second } = fixture(1);
    expect(controller.acceptSpecificQuestById('first', runtime, '1,1,0')).toBe(first);
    expect(controller.acceptSpecificQuestById('second', runtime, '1,1,0')).toBeNull();
    expect(controller.getAcceptedIds()).toEqual(['first']);
    expect(controller.getActive()).toEqual([first]);
    runtime.setFlag('applesEaten', 3);
    controller.handleCompletions(runtime);
    // The pending offer may be accepted after a slot becomes available.
    expect(controller.acceptOffered(runtime)).toBe(second);
    expect(controller.getCompletedIds()).toContain('first');
    expect(controller.getActive()).toEqual([second]);
  });
});
