import { describe, expect, it } from 'vitest';
import {
  createFoodConsumptionResult,
  createMichelinDiningResult,
  getRestaurantDefinition,
  getRestaurantFoodHunger,
  getRestaurantFoods,
  isRestaurantFoodItemId,
  MICHELIN_TASTING_MENU_REWARD,
} from '../restaurants.js';

describe('restaurant definitions', () => {
  it('catalogs every restaurant food once for inventory and menus', () => {
    const foods = getRestaurantFoods();
    const ids = foods.map((food) => food.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual([
      'food-snake-burger',
      'food-snake-fries',
      'food-snake-nuggets',
      'food-box-combo-extra-toast',
      'food-box-combo-coleslaw',
      'food-three-finger-combo',
      'food-caniac-combo',
    ]);
    expect(getRestaurantDefinition('snake-mcdonalds').purchaseOffers).toHaveLength(2);
    expect(getRestaurantDefinition('snake-canes').food).toHaveLength(4);
  });

  it('uses the same food data for hunger and active restaurant consumption', () => {
    expect(isRestaurantFoodItemId('food-caniac-combo')).toBe(true);
    expect(getRestaurantFoodHunger('food-snake-fries')).toBe(70);
    expect(createFoodConsumptionResult('snake-canes', 'food-caniac-combo', 1)).toEqual({
      success: true,
      message: "Cane's sauce hits different! +10 length, 1800 ticks of invulnerability.",
      lengthGained: 10,
      invulnerabilityTicks: 1800,
    });
  });

  it('charges every score for a Michelin tasting menu', () => {
    expect(
      createMichelinDiningResult({ currentRoomId: '1,2,0', roomsVisited: 1, score: 420 }),
    ).toEqual({
      ok: true,
      spentScore: 420,
      reward: MICHELIN_TASTING_MENU_REWARD,
      message:
        'The tasting menu is exquisite. You pay 420 score — every last bit of it — ' +
        'for +15 length and 5 minutes of invulnerability.',
    });
    expect(
      createMichelinDiningResult({ currentRoomId: '1,2,0', roomsVisited: 1, score: 0 }),
    ).toMatchObject({
      ok: false,
      reason: 'no-money',
      spentScore: 0,
    });
    expect(
      createMichelinDiningResult({ currentRoomId: '1,2,0', roomsVisited: 1, score: -150 }),
    ).toMatchObject({
      ok: false,
      reason: 'no-money',
      spentScore: 0,
    });
  });

  it('refuses a second seating in the same room, even after the cooldown', () => {
    expect(
      createMichelinDiningResult({
        currentRoomId: '1,2,0',
        dinedRoomIds: ['1,2,0'],
        lastDinedAtRoomCount: 1,
        roomsVisited: 101,
        score: 420,
      }),
    ).toMatchObject({ ok: false, reason: 'same-room', spentScore: 0 });
  });

  it('imposes a 100-room cooldown in other rooms', () => {
    const base = {
      currentRoomId: '3,4,0',
      dinedRoomIds: ['1,2,0'],
      lastDinedAtRoomCount: 1,
      score: 420,
    };
    expect(createMichelinDiningResult({ ...base, roomsVisited: 1 })).toMatchObject({
      ok: false,
      reason: 'cooldown',
      spentScore: 0,
      cooldownRemaining: 100,
    });
    expect(createMichelinDiningResult({ ...base, roomsVisited: 100 })).toMatchObject({
      ok: false,
      reason: 'cooldown',
      cooldownRemaining: 1,
    });
    expect(createMichelinDiningResult({ ...base, roomsVisited: 101 })).toEqual({
      ok: true,
      spentScore: 420,
      reward: MICHELIN_TASTING_MENU_REWARD,
      message:
        'The tasting menu is exquisite. You pay 420 score — every last bit of it — ' +
        'for +15 length and 5 minutes of invulnerability.',
    });
  });

  it('rejects unknown, out-of-stock, and wrong-restaurant food', () => {
    expect(createFoodConsumptionResult('snake-mcdonalds', 'food-caniac-combo', 1).success).toBe(
      false,
    );
    expect(createFoodConsumptionResult('snake-canes', 'food-caniac-combo', 0)).toEqual({
      success: false,
      message: 'No Caniac Combo remaining.',
      lengthGained: 0,
      invulnerabilityTicks: 0,
    });
    expect(createFoodConsumptionResult('snake-canes', 'mystery-meat', 1).message).toBe(
      'Unknown item.',
    );
  });
});
