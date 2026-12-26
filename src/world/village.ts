import type { GridConfig } from '../config/gameConfig.js';
import { vectorKey } from '../core/math.js';
import type { RandomGenerator } from '../core/rng.js';
import { biomeHasTag, biomeIsFamily, type BiomeId } from './biomes.js';
import { createHumanoidSpawn } from './humanoidSpawn.js';
import {
  fillRect,
  findRandomRectPlacement,
  pickOne,
  setTile,
  type StructurePlacementOptions,
} from './structurePlacement.js';
import type { RoomSnapshot } from './types.js';

const VILLAGE_NAMES: Record<BiomeId, readonly string[]> = {
  'verdigris-basin': ['Verdant Wake', 'Mossbell', 'Reedcross', 'The Green Measure', 'Basin Mercy'],
  'ember-waste': ['Ashwake', 'Cinder Rest', 'The Char Parish', 'Kiln Row', 'Ember Hollow'],
  'moonlit-parish': [
    'Lantern Wake',
    'Moon Chapel',
    'Pale Crossing',
    'The Bent Parish',
    'Silver Hollow',
  ],
  'sable-depths': [
    'Mourning Hollow',
    'Graveside Row',
    'The Black Nave',
    "Sepulcher's Reach",
    'Dusk Reliquary',
  ],
  'gloam-garden': ['Gloam Orchard', 'Rootwake', 'The Bent Arbor', 'Petal Grave', 'Thorn Vigil'],
  'elderwood-maze': ['Briarwake', 'The Green Labyrinth', 'Elder Root', 'Canopy Rest', 'Mossgate'],
  'sunken-ocean': ['Pearl Wake', 'Brine Rest', 'The Salt Chapel', 'Foamcross', 'Tide Hollow'],
  'mosaic-coast': ['Tilewake', 'Azul Rest', 'The Siesta Arcade', 'Fountaincross', 'Mosaic Hollow'],
  'home-hearth': ['Home Hearth', 'Hearthwake', 'The Quiet Room', 'Lamp Rest', 'Cinder Home'],
  'jade-peak-province': [
    'Jade Hollow',
    'Amberwake',
    'The Serene Peak',
    'Mistglade',
    'Blossom Rest',
  ],
  'liberty-badlands': ['Dustfork', 'Eaglegate', 'Bellrock', 'Pie Junction', 'Vacancy Wells'],
  rainforest: ['Rainwake', 'Vine Rest', 'The Green Canopy', 'Frogcross', 'Mist Hollow'],
  'wintergreen-forest': [
    'Pinewake',
    'Frost Rest',
    'The Needle Grove',
    'Snowcross',
    'Winter Hollow',
  ],
  'warm-coast': ['Coral Wake', 'Palm Rest', 'The Shell Parish', 'Lagooncross', 'Sun Hollow'],
  'frozen-sea': ['Ice Wake', 'Floe Rest', 'The White Chapel', 'Glaciercross', 'Brine Hollow'],
  'ember-caverns': ['Coalwake', 'Magma Rest', 'The Red Vault', 'Cindercross', 'Glow Hollow'],
  'fungal-grotto': ['Sporewake', 'Glowcap Rest', 'The Soft Vault', 'Mushcross', 'Grotto Hollow'],
  'root-buried-tunnels': [
    'Rootwake Below',
    'Loam Rest',
    'The Underbough',
    'Tapcross',
    'Burrow Hollow',
  ],
  'ash-steppe': ['Ashwake Flats', 'Soot Rest', 'The Grey Measure', 'Dustcross', 'Steppe Hollow'],
  'neon-underpass': ['Neon Wake', 'Glow Rest', 'The Underpass', 'Tubecross', 'Hotwire Hollow'],
  'glass-desert': ['Prism Wake', 'Shard Rest', 'The Glass Measure', 'Miragecross', 'Sun Hollow'],
  'amber-dunes': ['Amber Wake', 'Dune Rest', 'The Golden Measure', 'Sandcross', 'Cactus Hollow'],
  'titan-ribcage': ['Rib Wake', 'Marrow Rest', 'The Bone Nave', 'Ossuarycross', 'Titan Hollow'],
  'radioactive-orchard': [
    'Glow Wake',
    'Rad Rest',
    'The Green Orchard',
    'Isotopecross',
    'Mutant Hollow',
  ],
  'clockwork-quarry': [
    'Gear Wake',
    'Brass Rest',
    'The Clock Quarry',
    'Cogcross',
    'Pendulum Hollow',
  ],
  'provence-valley': [
    'Lavender Wake',
    'Vine Rest',
    'The Sunlit Orchard',
    'Baguettemeasure',
    'Rosse Hollow',
  ],
  'emerald-sound': [
    'Rain Wake',
    'Sound Rest',
    'The Drizzle Measure',
    'Needlecross',
    'Cedar Hollow',
  ],
} as const;

const VILLAGER_NAMES = [
  'Lindsey',
  'Ryan',
  'Aurex',
  'Belisar',
  'Cyrene',
  'Ilyra',
  'Thalestra',
] as const;
const VILLAGER_PORTRAITS = ['sage-1', 'sage-2', 'sage-3'] as const;
const SHOPKEEPER_NAMES = ['Marlow', 'Penny Coil', 'Brindle', 'Tillia'] as const;
const VILLAGE_ATTEMPTS = 28;
const VILLAGE_MARGIN = 5;
const SAFE_AREA_PADDING = 5;

export type VillageArchetype = NonNullable<NonNullable<RoomSnapshot['village']>['archetype']>;

/** Treat old village snapshots as normal, and do not assume a village context outside its bounds. */
export function villageArchetypeAt(
  village: RoomSnapshot['village'],
  position: { x: number; y: number } | undefined,
): VillageArchetype | undefined {
  if (!village || !position) return undefined;
  const area = village.safeArea;
  return position.x >= area.left &&
    position.x < area.left + area.width &&
    position.y >= area.top &&
    position.y < area.top + area.height
    ? (village.archetype ?? 'normal')
    : undefined;
}

export function selectVillageArchetype(
  biomeId: BiomeId,
  nearWater: boolean,
  rng: RandomGenerator,
): VillageArchetype {
  if (biomeIsFamily(biomeId, 'forest') && rng() < 0.7) return 'forest';
  if ((nearWater || biomeHasTag(biomeId, 'shore')) && rng() < 0.65) return 'fishing';
  if (
    (biomeIsFamily(biomeId, 'grassland') ||
      biomeId === 'provence-valley' ||
      biomeId === 'verdigris-basin') &&
    rng() < 0.55
  )
    return 'farming';
  return rng() < 0.4 ? 'crossroads' : 'normal';
}

type House = readonly [number, number, number, number, 'north' | 'south'];
const SPECIAL_HOUSES: Record<Exclude<VillageArchetype, 'normal'>, readonly House[]> = {
  crossroads: [
    [1, 1, 5, 4, 'south'],
    [12, 1, 5, 4, 'south'],
    [1, 9, 5, 4, 'north'],
    [12, 9, 5, 4, 'north'],
  ],
  farming: [
    [1, 1, 5, 4, 'south'],
    [12, 1, 5, 4, 'south'],
    [1, 9, 5, 4, 'north'],
  ],
  fishing: [
    [1, 1, 5, 4, 'south'],
    [12, 1, 5, 4, 'south'],
    [1, 9, 5, 4, 'north'],
  ],
  forest: [
    [1, 1, 5, 4, 'south'],
    [12, 3, 5, 4, 'south'],
    [3, 9, 5, 4, 'north'],
  ],
};

export type VillageDressing = 'lane' | 'field' | 'grass' | 'boardwalk';

interface VillageDressingPatch {
  x: number;
  y: number;
  width: number;
  height: number;
  tile: string;
  art?: VillageDressing;
}

const VILLAGE_DRESSING: Record<VillageArchetype, readonly VillageDressingPatch[]> = {
  normal: [],
  crossroads: [
    { x: 0, y: 5, width: 18, height: 4, tile: 'W', art: 'lane' },
    { x: 8, y: 0, width: 2, height: 14, tile: 'W', art: 'lane' },
    { x: 6, y: 5, width: 6, height: 4, tile: 'E' },
  ],
  farming: [
    ...[9, 11, 13].map(
      (y): VillageDressingPatch => ({ x: 11, y, width: 6, height: 1, tile: 'W', art: 'field' }),
    ),
    ...[10, 12].map(
      (y): VillageDressingPatch => ({ x: 11, y, width: 6, height: 1, tile: 'E', art: 'grass' }),
    ),
  ],
  fishing: [
    { x: 11, y: 9, width: 7, height: 5, tile: 'W', art: 'boardwalk' },
    { x: 12, y: 10, width: 6, height: 4, tile: '~' },
    { x: 14, y: 10, width: 2, height: 2, tile: 'W', art: 'boardwalk' },
  ],
  forest: [
    { x: 0, y: 5, width: 5, height: 4, tile: 'E', art: 'grass' },
    { x: 12, y: 8, width: 6, height: 6, tile: 'E', art: 'grass' },
    ...[
      [1, 6],
      [3, 8],
      [13, 10],
      [16, 12],
      [11, 11],
    ].map(([x, y]): VillageDressingPatch => ({ x, y, width: 1, height: 1, tile: '#' })),
  ],
};

/** Decoration is derived from the same patches used by generation; the current tile remains authoritative. */
export function villageDressingAt(
  village: RoomSnapshot['village'],
  x: number,
  y: number,
  tile: string,
): VillageDressing | undefined {
  if (!village || !village.archetype) return undefined;
  const localX = x - village.safeArea.left;
  const localY = y - village.safeArea.top;
  const patches = VILLAGE_DRESSING[village.archetype];
  for (let index = patches.length - 1; index >= 0; index--) {
    const patch = patches[index];
    if (
      localX >= patch.x &&
      localX < patch.x + patch.width &&
      localY >= patch.y &&
      localY < patch.y + patch.height
    ) {
      return tile === patch.tile ? patch.art : undefined;
    }
  }
  return undefined;
}

/** The generator's field patches are also the authoritative village crop boundaries. */
export function isVillageFarmPlot(room: RoomSnapshot, x: number, y: number): boolean {
  return villageDressingAt(room.village, x, y, room.layout[y]?.[x] ?? '') === 'field';
}

function drawHouse(
  layout: string[][],
  left: number,
  top: number,
  width: number,
  height: number,
  doorSide: 'south' | 'north',
): void {
  const right = left + width - 1;
  const bottom = top + height - 1;
  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const border = x === left || x === right || y === top || y === bottom;
      setTile(layout, x, y, border ? '#' : 'W');
    }
  }
  const cx = Math.floor((left + right) / 2);
  const doorY = doorSide === 'south' ? bottom : top;
  const rugY = doorSide === 'south' ? bottom - 1 : top + 1;
  const trimY = doorSide === 'south' ? bottom - 2 : top + 2;
  setTile(layout, cx, doorY, '.');
  setTile(layout, cx, rugY, 'E');
  setTile(layout, cx, trimY, 'T');
}

function drawMarketStall(layout: string[][], left: number, top: number): void {
  for (let x = left; x < left + 5; x += 1) {
    setTile(layout, x, top, 'S');
    setTile(layout, x, top + 1, 'A');
    setTile(layout, x, top + 2, 'E');
  }
  setTile(layout, left, top + 2, 'L');
  setTile(layout, left + 4, top + 2, 'L');
}

/** Only carve terrain, never structures or protected cells; keep a walkable ring around houses. */
function findForestVillageClearing(
  layout: string[][],
  grid: GridConfig,
  width: number,
  height: number,
  options: StructurePlacementOptions,
) {
  const margin = options.margin ?? VILLAGE_MARGIN;
  const centerX = Math.floor((grid.cols - width) / 2);
  const centerY = Math.floor((grid.rows - height) / 2);
  for (const [dx, dy] of [
    [0, 0],
    [-2, 0],
    [2, 0],
    [0, -2],
    [0, 2],
  ]) {
    const left = centerX + dx;
    const top = centerY + dy;
    if (
      left < margin ||
      top < margin ||
      left + width > grid.cols - margin ||
      top + height > grid.rows - margin
    )
      continue;
    let valid = true;
    let touchesPath = false;
    for (let y = top; y < top + height; y++) {
      for (let x = left; x < left + width; x++) {
        const tile = layout[y]?.[x];
        if ((tile !== '.' && tile !== '#') || options.forbiddenCells?.has(vectorKey({ x, y }))) {
          valid = false;
        }
        if (
          tile === '.' &&
          (x === left || x === left + width - 1 || y === top || y === top + height - 1)
        )
          touchesPath = true;
      }
    }
    if (valid && touchesPath) return { left, top, width, height };
  }
  return null;
}

export function tryPlaceVillage(
  layout: string[][],
  grid: GridConfig,
  rng: RandomGenerator,
  biomeId: BiomeId,
  options: StructurePlacementOptions & { forestClearing?: boolean } = {},
): {
  questGiver: RoomSnapshot['questGiver'];
  village: NonNullable<RoomSnapshot['village']>;
} | null {
  if (grid.cols < 26 || grid.rows < 18) return null;

  const plazaWidth = 6;
  const plazaHeight = 4;
  const footprintWidth = 18;
  const footprintHeight = plazaHeight + SAFE_AREA_PADDING * 2;
  const footprint = options.forestClearing
    ? findForestVillageClearing(layout, grid, footprintWidth, footprintHeight, options)
    : findRandomRectPlacement(layout, grid, rng, {
        width: footprintWidth,
        height: footprintHeight,
        margin: options.margin ?? VILLAGE_MARGIN,
        attempts: VILLAGE_ATTEMPTS,
        forbiddenCells: options.forbiddenCells,
      });
  if (!footprint) return null;

  const nearWater = layout
    .slice(Math.max(0, footprint.top - 5), footprint.top + footprint.height + 5)
    .some((row) =>
      row
        .slice(Math.max(0, footprint.left - 5), footprint.left + footprint.width + 5)
        .some((tile) => tile === '~' || tile === 'O'),
    );
  const archetype = options.forestClearing
    ? 'forest'
    : selectVillageArchetype(biomeId, nearWater, rng);
  const plaza = {
    left: footprint.left + 6,
    top: footprint.top + SAFE_AREA_PADDING,
    width: plazaWidth,
    height: plazaHeight,
  };
  const safeArea = { ...footprint };
  fillRect(layout, safeArea.left, safeArea.top, safeArea.width, safeArea.height, 'E');
  fillRect(layout, plaza.left, plaza.top, plaza.width, plaza.height, 'E');

  // Use existing safe-floor and water glyphs; decoration changes art, not collision or farming rules.
  for (const patch of VILLAGE_DRESSING[archetype]) {
    fillRect(
      layout,
      footprint.left + patch.x,
      footprint.top + patch.y,
      patch.width,
      patch.height,
      patch.tile,
    );
  }

  const lanterns = [
    { x: plaza.left + 1, y: plaza.top + 1 },
    { x: plaza.left + plaza.width - 2, y: plaza.top + 1 },
    { x: plaza.left + 1, y: plaza.top + plaza.height - 2 },
    { x: plaza.left + plaza.width - 2, y: plaza.top + plaza.height - 2 },
  ];
  lanterns.forEach((spot) => setTile(layout, spot.x, spot.y, 'L'));

  const patterns = [
    [
      [0, 4, 5, 4, 'south'],
      [13, 4, 5, 4, 'south'],
      [7, 10, 6, 4, 'north'],
    ],
    [
      [1, 1, 5, 4, 'south'],
      [12, 1, 5, 4, 'south'],
      [1, 9, 5, 4, 'north'],
      [12, 9, 5, 4, 'north'],
    ],
    [
      [0, 1, 5, 4, 'south'],
      [0, 7, 5, 4, 'north'],
      [12, 9, 5, 4, 'north'],
    ],
    [
      [1, 1, 5, 4, 'south'],
      [12, 2, 5, 4, 'south'],
      [1, 9, 5, 4, 'north'],
    ],
  ] as const;
  const favored = biomeId === 'provence-valley' || biomeId === 'verdigris-basin' ? 2 : 0;
  const pattern =
    archetype === 'normal'
      ? (patterns[rng() < 0.4 ? favored : Math.floor(rng() * patterns.length)] ?? patterns[0])
      : SPECIAL_HOUSES[archetype];
  for (const [x, y, width, height, door] of pattern) {
    drawHouse(layout, footprint.left + x, footprint.top + y, width, height, door);
  }

  const questSpot = {
    x: plaza.left + Math.floor(plaza.width / 2),
    y: plaza.top + Math.floor(plaza.height / 2),
  };
  setTile(layout, questSpot.x, questSpot.y, 'G');
  const stall = { left: plaza.left + 1, top: plaza.top - 3 };
  drawMarketStall(layout, stall.left, stall.top);
  const shopSpot = { x: stall.left + 2, y: stall.top + 2 };

  const residentSpots = [
    { x: plaza.left + 2, y: plaza.top + 2 },
    { x: plaza.left + plaza.width - 3, y: plaza.top + 2 },
    { x: plaza.left + 2, y: plaza.top + plaza.height - 3 },
    { x: plaza.left + plaza.width - 3, y: plaza.top + plaza.height - 3 },
  ].filter((spot) => spot.x !== questSpot.x || spot.y !== questSpot.y);

  const villagerName = pickOne(VILLAGER_NAMES, rng);
  const portraitId = pickOne(VILLAGER_PORTRAITS, rng);
  const villageName = pickOne(VILLAGE_NAMES[biomeId], rng);
  const residents = residentSpots.slice(0, 3).map((spot, index) => {
    const name =
      VILLAGER_NAMES[
        (Math.floor(rng() * VILLAGER_NAMES.length) + index + 1) % VILLAGER_NAMES.length
      ];
    const residentPortrait =
      VILLAGER_PORTRAITS[
        (Math.floor(rng() * VILLAGER_PORTRAITS.length) + index) % VILLAGER_PORTRAITS.length
      ];
    return createHumanoidSpawn(name, spot.x, spot.y, residentPortrait);
  });
  const shopkeeperName = pickOne(SHOPKEEPER_NAMES, rng);
  const shopkeeperPortrait = pickOne(VILLAGER_PORTRAITS, rng);

  return {
    questGiver: createHumanoidSpawn(villagerName, questSpot.x, questSpot.y, portraitId),
    village: {
      archetype,
      name: villageName,
      center: { x: questSpot.x, y: questSpot.y },
      safeArea,
      lanterns,
      residents,
      shopkeeper: createHumanoidSpawn(shopkeeperName, shopSpot.x, shopSpot.y, shopkeeperPortrait),
    },
  };
}
