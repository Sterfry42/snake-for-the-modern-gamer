import { defaultGameConfig } from '../config/gameConfig.js';
import { createRng, type RandomGenerator } from '../core/rng.js';
import { createBiomePaletteFromBiome, getBiomeDefinition, type BiomeId } from '../world/biomes.js';
import { generateCave } from '../caves/caveGenerator.js';
import { FISH_DEFINITIONS } from '../fishing/fishDefinitions.js';
import type { RoomSnapshot } from '../world/types.js';
import { isSolidTile } from '../world/tiles.js';
import { tryPlaceSnakeMcDonalds } from '../world/snakeMcDonalds.js';
import { tryPlaceSnakeCanes } from '../world/snakeCanes.js';
import { tryPlaceMichelinRestaurant } from '../world/michelinRestaurant.js';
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
import {
  createPhysicalHumanTown,
  createTownDistrictRoom,
  type TownDistrictKind,
} from '../world/town.js';
import {
  getHumanTownConnections,
  getHumanTownEntranceRoomId,
  getHumanTownExitRoomIds,
  getHumanTownFootprint,
  modularTownLayoutForSeed,
} from '../world/generation/townStructureResolver.js';
import type {
  MultiRoomStructurePlacement,
  ModularTownLayoutId,
} from '../world/generation/multiRoomStructures.js';
import { hashString } from '../world/generation/worldHash.js';
import { projectRuinedTown, tryPlaceWorldRuin, type StandaloneRuinKind } from '../world/ruins.js';
import { TerrainCanvas } from '../world/generation/terrainCanvas.js';
import type { RoomGenerationContext } from '../world/generation/types.js';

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

function shoreCamp(
  layout: string[][],
  rng: RandomGenerator,
  biome: BiomeId,
  kind: 'fishing' | 'derby',
): Partial<RoomSnapshot> | null {
  if (!FISH_DEFINITIONS.some((fish) => fish.biomeId === biome)) return null;
  // A continuous lake edge lets the real placer select 4x4 fishing or 8x3 derby sites.
  for (let x = 0; x < grid.cols; x += 1) {
    for (let y = 0; y < 5; y += 1) layout[y][x] = '~';
  }
  let first = true;
  const camp = tryPlaceWildernessCamp(
    layout,
    'atlas',
    biome,
    () => {
      if (!first) return rng();
      first = false;
      return kind === 'derby' ? 0.02 : 0.08;
    },
    new Set(),
  );
  return camp?.kind === kind ? { wildernessCamp: camp } : null;
}

const samples: Record<string, Placer> = {
  "McDonald's": (layout, rng) => field('snakeMcDonalds', tryPlaceSnakeMcDonalds(layout, grid, rng)),
  "Cane's": (layout, rng) => field('snakeCanes', tryPlaceSnakeCanes(layout, grid, rng)),
  'Michelin (3 stars)': (layout, rng) =>
    field('michelinRestaurant', tryPlaceMichelinRestaurant(layout, grid, rng)),
  'Hunting camp': (layout, rng, biome) =>
    field('wildernessCamp', tryPlaceWildernessCamp(layout, 'atlas', biome, rng, new Set())),
  'Fishing camp': (layout, rng, biome) => shoreCamp(layout, rng, biome, 'fishing'),
  'Fishing derby': (layout, rng, biome) => shoreCamp(layout, rng, biome, 'derby'),
  'Goblin camp': (layout, rng) => field('goblinCamp', tryPlaceGoblinCamp(layout, grid, rng)),
  'Tengu camp': (layout, rng) => field('tenguCamp', tryPlaceTenguCamp(layout, grid, rng)),
  Shrine: (layout, rng) => field('shrine', tryPlaceShrine(layout, grid, rng)),
  'Ramen stand': (layout, rng) => field('ramenStand', tryPlaceRamenStand(layout, grid, rng)),
  'Koi pond': (layout, rng) => field('koiPond', tryPlaceKoiPond(layout, grid, rng)),
  'Lavender farm': (layout, rng) => field('lavenderFarm', tryPlaceLavenderFarm(layout, grid, rng)),
  'Cheese shop': (layout, rng) => field('cheeseShop', tryPlaceCheeseShop(layout, grid, rng)),
  Garage: (layout, rng) => field('garage', tryPlaceGarage(layout, grid, rng)),
  Diner: (layout, rng) => field('allNiteDiner', tryPlaceAllNiteDiner(layout, grid, rng)),
  'Firework stand': (layout, rng) =>
    field('fireworkStand', tryPlaceFireworkStand(layout, grid, rng)),
  'Jackalope lodge': (layout, rng) =>
    field('jackalopeLodge', tryPlaceJackalopeLodge(layout, grid, rng)),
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
const inspector = get<HTMLParagraphElement>('tile-inspector');
const townControls = get<HTMLDivElement>('town-controls');
const townShape = get<HTMLSelectElement>('town-shape');
const townRoom = get<HTMLSelectElement>('town-room');
const townOverview = get<HTMLCanvasElement>('town-overview');
const townInventory = get<HTMLParagraphElement>('town-inventory');
let townRooms: RoomSnapshot[] = [];

const caveSamples = {
  'Fossil cave': 'fossilDigSite',
  'Shrine of Bad Probability': 'shrineOfBadProbability',
  'Random structure cave': 'randomStructureRoom',
} as const;
const ruinSamples: Record<string, StandaloneRuinKind> = {
  'Ruined house': 'house',
  'Ruined fort': 'fort',
  'Ancient temple': 'ancientTemple',
  'Ruined church': 'church',
  'Evil wizard tower': 'wizardTower',
};

for (const name of [
  ...Object.keys(samples),
  ...Object.keys(caveSamples),
  ...Object.keys(ruinSamples),
  'Modular town',
  'Ruined town',
]) {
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
  const ruinKind = ruinSamples[name];
  if (ruinKind) {
    const canvas = new TerrainCanvas(grid);
    const context: Pick<
      RoomGenerationContext,
      'roomId' | 'grid' | 'layout' | 'canvas' | 'spawnGuard' | 'ruins' | 'ruinDecorations'
    > = {
      roomId: '10,10,0',
      grid,
      layout: canvas.layout,
      canvas,
      spawnGuard: null,
    };
    if (!tryPlaceWorldRuin(context, seed.value, ruinKind)) return null;
    return {
      id: context.roomId,
      layout: canvas.toRows(),
      portals: [],
      ...createBiomePaletteFromBiome(getBiomeDefinition(biome), context.roomId),
      ruins: context.ruins,
      ruinDecorations: context.ruinDecorations,
    };
  }
  const template = caveSamples[name as keyof typeof caveSamples];
  if (template) {
    return generateCave({
      caveId: 'cave:atlas',
      parentRoomId: '10,10,0',
      templateId: template,
      grid,
      worldSeed: seed.value,
      returnPosition: { x: 2, y: 2 },
    }).room;
  }
  for (let attempt = 0; attempt < 64; attempt += 1) {
    const layout = Array.from({ length: grid.rows }, () => Array<string>(grid.cols).fill('.'));
    const rng = createRng(seed.value + ':' + attempt);
    const result = samples[name]?.(layout, rng, biome);
    if (!result) continue;
    return {
      id: '10,10,0',
      layout: layout.map((row) => row.join('')),
      portals: [],
      ...createBiomePaletteFromBiome(getBiomeDefinition(biome), '10,10,0'),
      ...result,
    };
  }
  return null;
}

function generateTownSample(): RoomSnapshot[] {
  const seedHash = hashString(seed.value);
  const biome = biomeSelect.value as BiomeId;
  const layoutId =
    townShape.value === 'auto'
      ? modularTownLayoutForSeed(seedHash)
      : (townShape.value as ModularTownLayoutId);
  const placement: MultiRoomStructurePlacement = {
    id: `atlas-town:${seedHash}`,
    kind: 'humanTown',
    seed: seedHash,
    layoutId,
    anchor: { x: 10, y: 10, z: 0 },
    bounds: { left: 10, top: 10, width: 6, height: 6, z: 0 },
  };
  const footprint = getHumanTownFootprint(placement);
  const districts: Record<string, TownDistrictKind> = Object.fromEntries(
    Object.entries(footprint.districts).map(([offset, district]) => {
      const [x = 0, y = 0] = offset.split(',').map(Number);
      return [`${10 + x},${10 + y},0`, district];
    }),
  );
  const town = createPhysicalHumanTown({
    biomeId: biome,
    seed: seedHash,
    townId: placement.id,
    districtRoomIds: districts,
    entranceRoomId: getHumanTownEntranceRoomId(placement),
    exitRoomIds: getHumanTownExitRoomIds(placement),
    entranceGateSide: footprint.entranceSide,
    exitGateSides: [footprint.exitSide],
    modularGrid: grid,
  });
  return Object.entries(footprint.districts).map(([offset, district]) => {
    const [x = 0, y = 0] = offset.split(',').map(Number);
    const roomId = `${10 + x},${10 + y},0`;
    const connections = getHumanTownConnections(placement, roomId);
    const room = createTownDistrictRoom({
      town,
      roomId,
      districtKind: district,
      grid,
      ...createBiomePaletteFromBiome(getBiomeDefinition(biome), roomId),
      connections,
    });
    if (structure.value !== 'Ruined town') return room;
    const sides = (['north', 'south', 'east', 'west'] as const).filter((side) => {
      const neighbor = connections[side];
      return !neighbor || !town.districtByRoomId[neighbor];
    });
    const gates = town.gates.filter((gate) => gate.townRoomId === roomId).map((gate) => gate.side);
    return projectRuinedTown(
      room,
      { placement, roomId, role: 'inside', district },
      grid,
      sides,
      gates,
    );
  });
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
      ctx.fillStyle = color(
        solid ? room.wallColor : (decoration?.floor ?? resolveFloorVisual(room, tile, x, y).color),
      );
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
  drawTownOverview();
  if (!currentRoom) {
    for (const id of ['old', 'new']) {
      const canvas = get<HTMLCanvasElement>(id);
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    }
    return;
  }
  drawRoom(get<HTMLCanvasElement>('old'), currentRoom, false);
  drawRoom(get<HTMLCanvasElement>('new'), currentRoom, true);
}

function drawTownOverview(): void {
  if (!townRooms.length) return;
  const coords = townRooms.map((room) => room.id.split(',').map(Number));
  const minX = Math.min(...coords.map(([x]) => x));
  const minY = Math.min(...coords.map(([, y]) => y));
  const width = Math.max(...coords.map(([x]) => x)) - minX + 1;
  const height = Math.max(...coords.map(([, y]) => y)) - minY + 1;
  const tileSize = 6;
  const w = grid.cols * tileSize,
    h = grid.rows * tileSize;
  townOverview.width = width * w;
  townOverview.height = height * h;
  const ctx = townOverview.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const sample = document.createElement('canvas');
  townRooms.forEach((room, i) => {
    const [x, y] = coords[i]!;
    drawRoom(sample, room, true);
    ctx.drawImage(sample, (x - minX) * w, (y - minY) * h, w, h);
    ctx.strokeStyle = room.id === currentRoom?.id ? '#f8d87c' : '#ffffff33';
    ctx.lineWidth = room.id === currentRoom?.id ? 3 : 1;
    ctx.strokeRect((x - minX) * w + 1, (y - minY) * h + 1, w - 2, h - 2);
  });
}

function generate(): void {
  const isTown = structure.value === 'Modular town' || structure.value === 'Ruined town';
  townControls.hidden = !isTown;
  townRooms = isTown ? generateTownSample() : [];
  townRoom.replaceChildren();
  for (const room of townRooms) {
    const option = document.createElement('option');
    option.value = room.id;
    option.textContent =
      room.id + ' · ' + (room.town?.districtByRoomId[room.id] ?? room.ruinedTown?.district);
    townRoom.append(option);
  }
  const town = townRooms[0]?.town;
  townInventory.textContent = town
    ? town.name +
      ' · ' +
      townRooms.length +
      ' rooms · ' +
      (town.modularPlan?.landmark?.kind ?? 'plaza') +
      ' · ' +
      town.residents.length +
      ' residents · ' +
      [
        ...town.buildings.map((building) => building.shortLabel ?? building.kind),
        ...(town.modularPlan?.features.map((feature) => feature.kind) ?? []),
      ].join(', ')
    : townRooms[0]?.ruinedTown
      ? townRooms[0].ruinedTown.name +
        ' · ' +
        townRooms.length +
        ' rooms · 0 civic residents · ' +
        townRooms.reduce((count, room) => count + (room.ruins?.length ?? 0), 0) +
        ' clearable sites'
      : '';
  currentRoom = isTown ? (townRooms[0] ?? null) : generateSample();
  if (currentRoom) {
    let changed = 0;
    let solid = 0;
    for (let y = 0; y < currentRoom.layout.length; y += 1) {
      for (let x = 0; x < currentRoom.layout[y].length; x += 1) {
        if (isSolidTile(currentRoom.layout[y][x])) solid += 1;
        if (roomDecorationAt(currentRoom, x, y) || structureBarrierMaterial(currentRoom, x, y))
          changed += 1;
      }
    }
    status.textContent =
      structure.value +
      ' · ' +
      seed.value +
      ' · ' +
      changed +
      ' contextual cells · ' +
      solid +
      ' solid cells (same on both sides)';
  } else {
    status.textContent =
      'No valid placement in 64 deterministic attempts. Try another seed or a fishing biome.';
  }
  inspector.textContent =
    'Select any tile in either preview to inspect its legacy glyph and resolved art.';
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

for (const id of ['old', 'new']) {
  const canvas = get<HTMLCanvasElement>(id);
  canvas.addEventListener('click', (event) => {
    if (!currentRoom) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) * canvas.width) / rect.width / grid.cell);
    const y = Math.floor(((event.clientY - rect.top) * canvas.height) / rect.height / grid.cell);
    const tile = currentRoom.layout[y]?.[x];
    if (!tile) return;
    const decoration = roomDecorationAt(currentRoom, x, y);
    const before = furnitureVariantForTile(tile);
    const after = decoration ? decoration.variant : before;
    const material = structureBarrierMaterial(currentRoom, x, y);
    inspector.textContent =
      '(' +
      x +
      ', ' +
      y +
      ') · glyph ' +
      tile +
      ' · legacy: ' +
      (before ?? 'terrain') +
      ' · contextual: ' +
      (after ?? 'terrain') +
      (material ? ' · ' + material + ' material' : '') +
      ' · ' +
      (isSolidTile(tile) ? 'solid' : tile === '~' ? 'liquid' : 'non-solid');
  });
}

get<HTMLButtonElement>('generate').addEventListener('click', generate);
structure.addEventListener('change', generate);
townShape.addEventListener('change', generate);
townOverview.addEventListener('click', (event) => {
  if (!townRooms.length) return;
  const rect = townOverview.getBoundingClientRect();
  const x = Math.floor(
    ((event.clientX - rect.left) * townOverview.width) / rect.width / (grid.cols * 6),
  );
  const y = Math.floor(
    ((event.clientY - rect.top) * townOverview.height) / rect.height / (grid.rows * 6),
  );
  const coords = townRooms.map((room) => room.id.split(',').map(Number));
  const minX = Math.min(...coords.map(([rx]) => rx));
  const minY = Math.min(...coords.map(([, ry]) => ry));
  const room = townRooms.find((entry) => entry.id === `${minX + x},${minY + y},0`);
  if (room) {
    currentRoom = room;
    townRoom.value = room.id;
    redraw();
  }
});
townRoom.addEventListener('change', () => {
  currentRoom = townRooms.find((room) => room.id === townRoom.value) ?? null;
  redraw();
});
biomeSelect.addEventListener('change', generate);
collision.addEventListener('change', redraw);
glyphs.addEventListener('change', redraw);
filter.addEventListener('input', renderAtlas);
background.addEventListener('change', renderAtlas);
generate();
renderAtlas();
