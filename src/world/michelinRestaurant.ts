import type { GridConfig } from '../config/gameConfig.js';
import type { RandomGenerator } from '../core/rng.js';
import {
  DEFAULT_RESTAURANT_BUILDING,
  drawRestaurantCounter,
  drawRestaurantShell,
  drawRestaurantSign,
  drawRestaurantSouthEntrance,
  findRestaurantBuildingPlacement,
} from './restaurantBuilding.js';
import { pickOne, setTile } from './structurePlacement.js';

// The wise old snake considers a three-star tasting menu "dangerous but delicious."

export interface MichelinRestaurantData {
  host: {
    name: string;
    x: number;
    y: number;
  };
  chef: {
    name: string;
    x: number;
    y: number;
  };
  bounds: { left: number; top: number; width: number; height: number };
  restaurantName: string;
  stars: 3;
}

const RESTAURANT_NAMES = [
  "Le Serpent d'Or",
  'Maison Couvre-Queue',
  'Trois Serpents',
  'Sable et Silt',
  'Le Cygne Vert',
  'Maison Écaille',
] as const;

const HOST_NAMES = ["Maître d'Hiss", 'Madame Brillante', 'The Sommelier', 'Chef Patron'] as const;

const CHEF_NAMES = ['Chef Croquant', 'Chef Écaille', 'La Flamme', 'Chef Velours'] as const;

export function tryPlaceMichelinRestaurant(
  layout: string[][],
  grid: GridConfig,
  rng: RandomGenerator,
  options: { forbiddenCells?: ReadonlySet<string>; margin?: number } = {},
): MichelinRestaurantData | null {
  const placement = findRestaurantBuildingPlacement(layout, grid, rng, {
    ...options,
    margin: options.margin ?? DEFAULT_RESTAURANT_BUILDING.margin,
  });
  if (!placement) return null;

  drawRestaurantShell(layout, placement);
  drawRestaurantSign(layout, placement, '★', 3);
  const host = drawRestaurantCounter(layout, placement, 'S');

  const { bounds, right } = placement;
  const kitchenY = bounds.top + 2;
  const chef = { x: right - 3, y: kitchenY };
  setTile(layout, chef.x, chef.y, 'K');

  for (const tableTop of [bounds.top + 5, bounds.top + 8]) {
    setTile(layout, bounds.left + 2, tableTop, 'T');
    setTile(layout, bounds.left + 3, tableTop, 'T');
    setTile(layout, bounds.left + 2, tableTop + 1, 'T');
    setTile(layout, bounds.left + 3, tableTop + 1, 'T');
  }

  drawRestaurantSouthEntrance(layout, placement);

  return {
    host: { name: pickOne(HOST_NAMES, rng), ...host },
    chef: { name: pickOne(CHEF_NAMES, rng), ...chef },
    bounds,
    restaurantName: pickOne(RESTAURANT_NAMES, rng),
    stars: 3,
  };
}
