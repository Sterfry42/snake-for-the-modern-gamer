import {
  FARM_RECIPES,
  resolveProduce,
  type CropDefinition,
  type CropQuality,
} from '../farming/cropCatalog.js';
import { getRestaurantFoodHunger } from '../shops/restaurants.js';

/** Numeric effect of using a food/drink through SnakeGame.useInventoryItem's simple fallback. */
export interface SimpleFoodEffect {
  hunger?: number;
  heal?: number;
  temperatureRelief?: number;
  disorientTicks?: number;
}

export interface SimpleFoodResult {
  effect: SimpleFoodEffect | undefined;
  produce?: { crop: CropDefinition; quality: CropQuality };
  isMeal: boolean;
  restaurantHunger?: number;
}

/** Effects for fixed foods, by item id. Farm recipes and produce/restaurant food take precedence over these. */
export const SIMPLE_FOOD_EFFECTS: Readonly<Record<string, SimpleFoodEffect>> = {
  'raw-meat': { hunger: 35 },
  'fish-meat': { hunger: 30 },
  'cooked-meat': { hunger: 70, heal: 1 },
  'cooked-fish': { hunger: 65, temperatureRelief: 1200 },
  honey: { heal: 1, temperatureRelief: 1800 },
  ramen: { hunger: 999, heal: 1, temperatureRelief: 3500 },
  senbei: { hunger: 30 },
  egg: { hunger: 25 },
  'chicken-fried': { hunger: 55 },
  'healing-potion': { heal: 2 },
  beer: { disorientTicks: 100 },
  wine: { disorientTicks: 140 },
};

/** Meal resolution mirrors the fallback in SnakeGame.useInventoryItem. */
export function resolveSimpleFoodEffect(itemId: string): SimpleFoodResult {
  const restaurantHunger = getRestaurantFoodHunger(itemId);
  const produce = resolveProduce(itemId);
  const meal = FARM_RECIPES.find((recipe) => `food-${recipe.id}` === itemId);
  const effect = meal
    ? { hunger: 90, heal: 1 }
    : produce && !produce.crop.contraband
      ? { hunger: 25 }
      : restaurantHunger === undefined
        ? SIMPLE_FOOD_EFFECTS[itemId]
        : { hunger: restaurantHunger };
  return { effect, produce, isMeal: Boolean(meal), restaurantHunger };
}
