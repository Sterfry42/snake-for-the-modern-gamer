import { Quest, type QuestRuntime } from '../quest.js';
import { CountingQuest } from './countingQuest.js';

export const FARM_HARVEST_ID = 'farm-first-harvest';
export const FARM_ORDER_ID = 'farm-harvest-order';
export const FARM_ORDER_FLAG = 'farm.quest.order';
export const MAPPED_TREASURE_ID = 'mapped-treasure';
export const MAPPED_TREASURE_FLAG = 'quest.treasure.mapped';

export interface FarmOrder {
  cropId: string;
  label: string;
  quantity: number;
}
export interface MappedTreasure {
  roomId: string;
  collected: boolean;
  rejectedRooms: string[];
}

/** Produce of any quality qualifies; make a complete debit plan before changing inventory. */
export function planCropDelivery(
  order: FarmOrder,
  inventory: readonly (readonly [string, number])[],
  cropOf: (id: string) => string | undefined,
): Array<[string, number]> | null {
  let remaining = order.quantity;
  const plan: Array<[string, number]> = [];
  for (const [id, count] of inventory) {
    if (cropOf(id) !== order.cropId || count <= 0) continue;
    const take = Math.min(remaining, count);
    plan.push([id, take]);
    remaining -= take;
    if (remaining === 0) return plan;
  }
  return null;
}

class FarmOrderQuest extends Quest {
  constructor() {
    super(
      FARM_ORDER_ID,
      'Harvest Order',
      'Deliver the requested produce to the farmer who commissioned it.',
    );
  }
  override isCompleted(): boolean {
    return false;
  }
  override onReward(runtime: QuestRuntime): void {
    runtime.addScore(45);
    runtime.addItem('farm-compost', 2);
  }
}

class MappedTreasureQuest extends Quest {
  constructor() {
    super(
      MAPPED_TREASURE_ID,
      'The Gilded Remains',
      'Recover the treasure at the location marked by a mapper.',
    );
  }
  override isCompleted(runtime: QuestRuntime): boolean {
    return runtime.getFlag<MappedTreasure>(MAPPED_TREASURE_FLAG)?.collected === true;
  }
  override onReward(runtime: QuestRuntime): void {
    runtime.addScore(25);
    runtime.addItem('cloak-firebreak', 1);
  }
}
export default [
  new CountingQuest(
    FARM_HARVEST_ID,
    'Growing Pains',
    'Harvest three crops you planted yourself.',
    'farm.quest.ownHarvests',
    3,
    (runtime) => {
      runtime.addScore(50);
      runtime.addItem('farm-compost', 3);
    },
  ),
  new FarmOrderQuest(),
  new MappedTreasureQuest(),
];
