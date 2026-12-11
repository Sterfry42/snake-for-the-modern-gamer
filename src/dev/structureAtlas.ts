import { defaultGameConfig } from '../config/gameConfig.js';
import { createRng, type RandomGenerator } from '../core/rng.js';
import type { BiomeId } from '../world/biomes.js';
import type { RoomSnapshot } from '../world/types.js';
import { isSolidTile } from '../world/tiles.js';
import { tryPlaceSnakeMcDonalds } from '../world/snakeMcDonalds.js';
import { tryPlaceSnakeCanes } from '../world/snakeCanes.js';
import { tryPlaceWildernessCamp } from '../world/wildernessCamp.js';
import { tryPlaceGoblinCamp } from '../world/goblinCamp.js';
import { tryPlaceTenguCamp } from '../world/tenguCamp.js';
import { tryPlaceShrine } from '../world/shrine.js';
import { tryPlaceRamenStand } from '../world/ramenStand.js';
import { tryPlaceKoiPond } from '../world/koiPond.js';
import { tryPlaceLavenderFarm } from '../world/lavenderFarm.js';
import { tryPlaceCheeseShop } from '../world/cheeseShop.js';
import { tryPlaceGarage } from '../world/garage.js';
import { tryPlaceAllNiteDiner } from '../world/allNiteDiner.js';
import { tryPlaceFireworkStand } from '../world/fireworkStand.js';
import { tryPlaceJackalopeLodge } from '../world/jackalopeLodge.js';
import { tryPlaceRoadsideMonument } from '../world/roadsideMonument.js';
import { tryPlaceMolemanDigSite } from '../world/molemanDigSite.js';
import { tryPlaceQuestHouse } from '../world/questHouse.js';
import { tryPlaceVillage } from '../world/village.js';
import {
  furnitureSpriteRecipe,
  furnitureVariantForTile,
  type FurnitureSpriteVariant,
} from '../ui/spriteRecipes/furnitureRecipe.js';
import {
  drawStructureProp,
  STRUCTURE_PROP_VARIANTS,
} from '../ui/spriteRecipes/structurePropArt.js';
import {
  roomDecorationAt,
  structureBarrierMarks,
  structureBarrierMaterial,
} from '../ui/presentation/roomDecoration.js';
import { resolveFloorVisual } from '../ui/presentation/tileVisualResolver.js';

const grid = defaultGameConfig.grid;
const palette = {
  couch: { fill: '#ffb26b', accent: '#ffd8a8', outline: '#7c4a27' },
  kitchen: { fill: '#5ac8c0', accent: '#c7fff7', outline: '#24504d' },
  bed: { fill: '#ffb3c1', accent: '#fff0f4', outline: '#6e4350' },
  plant: { fill: '#62d96b', accent: '#9a6b3d', outline: '#29472d' },
  lamp: { fill: '#ffe58a', accent: '#fff6c7', outline: '#6c5a25' },
  garden: { fill: '#7a5430', accent: '#68c06a', outline: '#3f2e1d' },
  gardenReady: { fill: '#7a5430', accent: '#f04444', outline: '#3f2e1d' },
};

function field<K extends keyof RoomSnapshot>(
  key: K,
  value: RoomSnapshot[K] | null | undefined,
): Partial<RoomSnapshot> | null {
  return value == null ? null : ({ [key]: value } as Pick<RoomSnapshot, K>);
}

type Placer = (
  layout: string[][],
  rng: RandomGenerator,
  biome: BiomeId,
) => Partial<RoomSnapshot> | null;

const samples: Record<string, Placer> = {
  "McDonald's": (layout, rng) => field('snakeMcDonalds', tryPlaceSnakeMcDonalds(layout, grid, rng)),
  "Cane's": (layout, rng) => field('snakeCanes', tryPlaceSnakeCanes(layout, grid, rng)),
  'Hunting camp': (layout, rng, biome) =>
    field('wildernessCamp', tryPlaceWildernessCamp(layout, 'atlas', biome, rng, new Set())),
  'Goblin camp': (layout, rng) => field('goblinCamp', tryPlaceGoblinCamp(layout, grid, rng)),
  'Tengu camp': (layout, rng) => field('tenguCamp', tryPlaceTenguCamp(layout, grid, rng)),
  Shrine: (layout, rng) => field('shrine', tryPlaceShrine(layout, grid, rng)),
  'Ramen stand': (layout, rng) => field('ramenStand', tryPlaceRamenStand(layout, grid, rng)),
  'Koi pond': (layout, rng) => field('koiPond', tryPlaceKoiPond(layout, grid, rng)),
  'Lavender farm': (layout, rng) => field('lavenderFarm', tryPlaceLavenderFarm(layout, grid, rng)),
  'Cheese shop': (layout, rng) => field('cheeseShop', tryPlaceCheeseShop(layout, grid, rng)),
  Garage: (layout, rng) => field('garage', tryPlaceGarage(layout, grid, rng)),
  Diner: (layout, rng) => field('allNiteDiner', tryPlaceAllNiteDiner(layout, grid, rng)),
  'Firework stand': (layout, rng) => field('fireworkStand', tryPlaceFireworkStand(layout, grid, rng)),
  'Jackalope lodge': (layout, rng) => field('jackalopeLodge', tryPlaceJackalopeLodge(layout, grid, rng)),
  Monument: (layout, rng) => field('roadsideMonument', tryPlaceRoadsideMonument(layout, grid, rng)),
  'Dig site': (layout, rng, biome) =>
    field('molemanDigSite', tryPlaceMolemanDigSite(layout, grid, rng, { biomeId: biome })),
  'Quest house': (layout, rng) => {
    const result = tryPlaceQuestHouse(layout, grid, rng);
    return result ? { questGiver: result.questGiver } : null;
  },
  Village: (layout, rng, biome) => {
    const result = tryPlaceVillage(layout, grid, rng, biome);
    return result ? { village: result.village, questGiver: result.questGiver } : null;
  },
};

function get<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error('Missing atlas element: ' + id);
  return el as T;
}

const structure = get<HTMLSelectElement>('structure');
const seed = get<HTMLInputElement>('seed');
const biomeSelect = get<HTMLSelectElement>('biome');
const collision = get<HTMLInputElement>('collision');
const glyphs = get<HTMLInputElement>('glyphs');
const status = get<HTMLParagraphElement>('status');
const filter = get<HTMLInputElement>('filter');
const background = get<HTMLSelectElement>('background');
const atlas = get<HTMLDivElement>('atlas');

for (const name of Object.keys(samples)) {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = name;
  structure.append(option);
}

function color(value: number): string {
  return '#' + value.toString(16).padStart(6, '0');
}

function generateSample(): RoomSnapshot | null {
  const name = structure.value;
  const biome = biomeSelect.value as BiomeId;
  for (let attempt = 0; attempt < 64; attempt += 1) {
    const layout = Array.from({ length: grid.rows }, () => Array<string>(grid.cols).fill('.'));
    const rng = createRng(seed.value + ':' + attempt);
    const result = samples[name]?.(layout, rng, biome);
    if (!result) continue;
    return {
      id: '10,10,0',
      layout: layout.map((row) => row.join('')),
      portals: [],
      biomeId: biome,
      biomeTitle: biome,
      backgroundColor: biome === 'liberty-badlands' ? 0xd6c09a : 0x52634a,
      wallColor: biome === 'liberty-badlands' ? 0x173b6d : 0x303c2b,
      wallOutlineColor: biome === 'liberty-badlands' ? 0x07152c : 0x202b1d,
      ...result,
    };
  }
  return null;
}

const spriteCache = new Map<FurnitureSpriteVariant, HTMLCanvasElement>();

function sprite(variant: FurnitureSpriteVariant): HTMLCanvasElement {
  const existing = spriteCache.get(variant);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = grid.cell;
  canvas.height = grid.cell;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  furnitureSpriteRecipe.draw(ctx, variant, grid.cell, palette);
  spriteCache.set(variant, canvas);
  return canvas;
}

function drawRoom(canvas: HTMLCanvasElement, room: RoomSnapshot, decorated: boolean): void {
  const cell = grid.cell;
  canvas.width = grid.cols * cell;
  canvas.height = grid.rows * cell;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < room.layout.length; y += 1) {
    for (let x = 0; x < room.layout[y].length; x += 1) {
      const tile = room.layout[y][x];
      const decoration = decorated ? roomDecorationAt(room, x, y) : undefined;
      const px = x * cell;
      const py = y * cell;
      const solid = isSolidTile(tile);
      ctx.fillStyle = color(solid ? room.wallColor : decoration?.floor ?? resolveFloorVisual(room, tile, x, y).color);
      ctx.fillRect(px, py, cell, cell);
      ctx.strokeStyle = solid ? color(room.wallOutlineColor) : '#ffffff10';
      ctx.lineWidth = solid ? 2 : 1;
      ctx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
      if (solid && decorated) {
        const material = structureBarrierMaterial(room, x, y);
        if (material) {
          for (const mark of structureBarrierMarks(material, cell)) {
            ctx.globalAlpha = mark.alpha;
            ctx.fillStyle = color(mark.color);
            ctx.fillRect(px + mark.x, py + mark.y, mark.width, mark.height);
          }
          ctx.globalAlpha = 1;
        }
      }
      const variant = decoration ? decoration.variant : furnitureVariantForTile(tile);
      if (variant) ctx.drawImage(sprite(variant), px, py);
      if (collision.checked && solid) {
        ctx.fillStyle = '#e64c4c55';
        ctx.fillRect(px, py, cell, cell);
      }
      if (glyphs.checked) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '10px monospace';
        ctx.fillText(tile, px + 2, py + 10);
      }
    }
  }
}

let currentRoom: RoomSnapshot | null = null;

function redraw(): void {
  if (!currentRoom) return;
  drawRoom(get<HTMLCanvasElement>('old'), currentRoom, false);
  drawRoom(get<HTMLCanvasElement>('new'), currentRoom, true);
}

function generate(): void {
  currentRoom = generateSample();
  status.textContent = currentRoom
    ? structure.value + ' · ' + seed.value + ' · same authored layout on both sides'
    : 'No valid placement in 64 deterministic attempts. Try another seed.';
  redraw();
}

function renderAtlas(): void {
  atlas.replaceChildren();
  for (const variant of STRUCTURE_PROP_VARIANTS) {
    if (!variant.toLowerCase().includes(filter.value.trim().toLowerCase())) continue;
    const card = document.createElement('div');
    card.className = 'tile';
    const name = document.createElement('span');
    name.textContent = variant;
    card.append(name);
    for (const enlarged of [false, true]) {
      const canvas = document.createElement('canvas');
      canvas.width = grid.cell;
      canvas.height = grid.cell;
      canvas.style.background = background.value;
      if (enlarged) canvas.className = 'enlarged';
      const ctx = canvas.getContext('2d');
      if (ctx) drawStructureProp(ctx, variant, grid.cell);
      card.append(canvas);
    }
    atlas.append(card);
  }
}

get<HTMLButtonElement>('generate').addEventListener('click', generate);
structure.addEventListener('change', generate);
biomeSelect.addEventListener('change', generate);
collision.addEventListener('change', redraw);
glyphs.addEventListener('change', redraw);
filter.addEventListener('input', renderAtlas);
background.addEventListener('change', renderAtlas);
generate();
renderAtlas();
