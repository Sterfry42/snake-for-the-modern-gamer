import type { RoomGenerationContext } from '../types.js';
import { biomeCountsAs, getBiomeDefinition } from '../../biomes.js';
import { hashWorldCoordinate, hashChance } from '../worldHash.js';
import { vectorKey } from '../../../core/math.js';
import type { VegetationType } from '../../types.js';

export const ALL_VEGETATION_VARIANTS: readonly VegetationType[] = [
  'grass-1',
  'grass-2',
  'grass-3',
  'grass-4',
  'grass-5',
  'flower-1',
  'flower-2',
  'flower-3',
  'flower-4',
  'flower-5',
  'bush-1',
  'bush-2',
  'bush-3',
  'bush-4',
  'bush-5',
  'mushroom-1',
  'mushroom-2',
  'mushroom-3',
  'mushroom-4',
  'mushroom-5',
  'vine-1',
  'vine-2',
  'vine-3',
  'vine-4',
  'vine-5',
  'rock-1',
  'rock-2',
  'rock-3',
  'rock-4',
  'rock-5',
  'tree-1',
  'tree-2',
  'tree-3',
  'tree-4',
  'tree-5',
  'decor-1',
  'decor-2',
  'decor-3',
  'decor-4',
  'decor-5',
  'cactus-1',
  'cactus-2',
  'cactus-3',
  'cactus-4',
  'cactus-5',
] as const;

export function placeVegetation(context: RoomGenerationContext): void {
  const vegetation = context.vegetation;
  vegetation.length = 0;

  if (context.townMembership || context.townAdjacency) return;

  const biomeId = context.palette.biomeId;
  if (biomeId === 'elderwood-maze' || biomeCountsAs(biomeId, 'ocean')) return;

  const biome = getBiomeDefinition(biomeId);
  const density = biome.vegetationDensity ?? 10;
  if (density <= 0) return;

  placeAmbientTrees(context);

  const maxVegetation = 32;
  const { cols, rows } = context.grid;
  const margin = 1;
  const validCols = cols - 2 * margin;
  const validRows = rows - 2 * margin;
  if (validCols <= 0 || validRows <= 0) return;

  const roomIdParts = context.roomId.split(',').map(Number);
  const roomX = roomIdParts[0] ?? 0;
  const roomY = roomIdParts[1] ?? 0;
  const roomZ = roomIdParts[2] ?? 0;

  for (let y = margin; y < margin + validRows && vegetation.length < maxVegetation; y++) {
    for (let x = margin; x < margin + validCols && vegetation.length < maxVegetation; x++) {
      if (context.layout[y]?.[x] !== '.') continue;
      if (context.spawnGuard?.protected?.has(vectorKey({ x, y }))) continue;
      if (context.protectedCells?.has(vectorKey({ x, y }))) continue;

      const hash = hashWorldCoordinate({
        x: roomX,
        y: roomY,
        z: roomZ,
        salt: 2001,
        featureSalt: x * 1000 + y,
      });

      if (hashChance(hash, density)) {
        const variantIdx = hash % ALL_VEGETATION_VARIANTS.length;
        vegetation.push({ x, y, variant: ALL_VEGETATION_VARIANTS[variantIdx] });
      }
    }
  }
}

/** Only open surface landscapes get ambient trees; forest wall tiles are a separate feature. */
const AMBIENT_TREE_BIOMES = new Set([
  'verdigris-basin',
  'gloam-garden',
  'provence-valley',
  'wintergreen-forest',
  'jade-peak-province',
  'moonlit-parish',
  'rainforest',
]);

/** A single solid trunk supports a walkable canopy sized for its biome. */
export function placeAmbientTrees(context: RoomGenerationContext): void {
  const { grid, palette, roomId } = context;
  if (
    !AMBIENT_TREE_BIOMES.has(palette.biomeId) ||
    context.townMembership ||
    context.townAdjacency ||
    context.spawnGuard ||
    (context.archetype &&
      context.archetype.id !== 'classic' &&
      context.archetype.id !== 'open-clearing') ||
    context.village ||
    context.goblinCamp ||
    context.questGiver ||
    context.garage ||
    context.lavenderFarm ||
    context.cheeseShop ||
    context.koiPond ||
    context.temperatureReliefs?.length
  ) {
    return;
  }
  const [roomX = 0, roomY = 0, roomZ = 0] = roomId.split(',').map(Number);
  if (roomZ !== 0) return;
  if (hashWorldCoordinate({ x: roomX, y: roomY, z: roomZ, salt: 0x7ae0 }) % 3 === 0) return;
  const candidates: Array<{ x: number; y: number; hash: number }> = [];
  for (let y = 7; y < grid.rows - 6; y += 1) {
    for (let x = 6; x < grid.cols - 6; x += 1) {
      const hash = hashWorldCoordinate({
        x: roomX,
        y: roomY,
        z: roomZ,
        salt: 0x7aee,
        featureSalt: x * 1000 + y,
      });
      if (hashChance(hash, 2)) candidates.push({ x, y, hash });
    }
  }
  candidates.sort((a, b) => a.hash - b.hash || a.y - b.y || a.x - b.x);
  let placed = 0;
  for (const { x, y, hash } of candidates) {
    if (placed >= 3) break;
    const size: 3 | 5 | 7 =
      hashWorldCoordinate({
        x: roomX,
        y: roomY,
        z: roomZ,
        salt: 0x7aef,
        featureSalt: x * 1000 + y,
      }) %
        13 ===
      0
        ? 7
        : hash % 3 === 0
          ? 5
          : 3;
    const radius = (size - 1) / 2;
    let clear = true;
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        const key = vectorKey({ x: x + dx, y: y + dy });
        if (context.layout[y + dy]?.[x + dx] !== '.' || context.protectedCells?.has(key)) {
          clear = false;
        }
      }
    }
    if (!clear) continue;
    if (
      context.vegetation.some(
        (tree) =>
          tree.ambientTree &&
          Math.abs(tree.x - x) < radius + (tree.canopySize ?? 3) / 2 + 1 &&
          Math.abs(tree.y - y) < radius + (tree.canopySize ?? 3) / 2 + 1,
      )
    ) {
      continue;
    }
    context.canvas.set(x, y, '#');
    context.vegetation.push({ x, y, variant: 'tree-1', ambientTree: true, canopySize: size });
    placed += 1;
  }
}
