import { isSolidTile } from '../../world/tiles.js';
import type { RoomSnapshot } from '../../world/types.js';
import type { StructurePropVariant } from '../spriteRecipes/structurePropArt.js';

export interface RoomDecoration {
  /** Null intentionally suppresses an unrelated legacy furniture sprite. */
  variant: StructurePropVariant | null;
  floor?: number;
}

type Point = { x: number; y: number };
type Bounds = { left: number; top: number; width: number; height: number };
const WOOD = 0x6d5845;
const STONE = 0xb7ab96;
const DIRT = 0x796449;
const METAL = 0x777972;

function at(point: Point | undefined, x: number, y: number): boolean {
  return point?.x === x && point.y === y;
}

function inside(bounds: Bounds, x: number, y: number): boolean {
  return (
    x >= bounds.left &&
    x < bounds.left + bounds.width &&
    y >= bounds.top &&
    y < bounds.top + bounds.height
  );
}

function near(point: Point, x: number, y: number, rx: number, ry = rx): boolean {
  return Math.abs(x - point.x) <= rx && Math.abs(y - point.y) <= ry;
}

function prop(variant: StructurePropVariant | null, floor?: number): RoomDecoration {
  return { variant, floor };
}

function hasAuthoredFixture(room: RoomSnapshot): boolean {
  return Boolean(
    room.town ||
    room.townPerimeter ||
    room.layer ||
    room.snakeMcDonalds ||
    room.snakeCanes ||
    room.garage ||
    room.molemanDigSite ||
    room.cheeseShop ||
    room.bulletTrainStation ||
    room.rollercoasterStation,
  );
}

/**
 * Legacy layout characters are gameplay data, not globally unique art IDs.
 * Resolve their intended object using the authored structure and local position.
 * Never mutate the layout, RNG, safe-zone state or collision rules here.
 */
export function roomDecorationAt(
  room: RoomSnapshot,
  x: number,
  y: number,
): RoomDecoration | undefined {
  const tile = room.layout[y]?.[x];
  if (!tile || isSolidTile(tile) || tile === 'G' || tile === 'v') return undefined;
  if (room.archetypeId === 'cherry-garden' && tile === 'C' && !hasAuthoredFixture(room))
    return prop('cherryTree');
  if (
    room.archetypeId === 'bamboo-thicket' &&
    tile === 'B' &&
    !room.town &&
    !room.townPerimeter &&
    !room.layer
  )
    return prop('bamboo');
  if (room.archetypeId === 'shrine-courtyard' && tile === 'T' && !hasAuthoredFixture(room))
    return prop('torii', STONE);
  const bench = room.ruinedTown?.bench;
  if (bench?.x === x && bench.y === y) return prop('workbench', 0xc79450);
  const ruin = tile === '.' ? room.ruinDecorations?.[`${x},${y}`] : undefined;
  if (ruin) {
    const floor =
      ruin.floor === 'stone'
        ? 0x969387
        : ruin.floor === 'road'
          ? 0x928a77
          : ruin.floor === 'arcane'
            ? 0x675a78
            : undefined;
    return prop(ruin.variant, floor);
  }
  if (room.town?.modularPlan && !room.layer) {
    const feature = room.town.modularPlan.features.find(
      (entry) => entry.roomId === room.id && inside(entry.bounds, x, y),
    );
    if (feature?.kind === 'graveyard' && tile === 'M')
      return prop('headstone', room.backgroundColor);
    if (feature?.kind === 'garden' && tile === 'P') return prop('lavender', DIRT);
    if (feature?.kind === 'stalls' && tile === 'S') return prop('marketStall', STONE);
    if (feature?.kind === 'detention' && tile === 'M') return prop('documents', STONE);
  }
  // Transit entrances have dedicated top-down artwork; never render a couch on the coaster.
  if (
    room.rollercoasterStation &&
    tile === 'C' &&
    x === room.rollercoasterStation.entranceX &&
    y === room.rollercoasterStation.entranceY
  )
    return prop(null, METAL);

  const camp = room.wildernessCamp;
  if (camp && camp.protectedCells.some((p) => at(p, x, y))) {
    if (tile === 'T') return prop('tent', room.backgroundColor);
    if (tile === 'L') return prop('campfire', room.backgroundColor);
    if (tile === '.' && !camp.residents.some((r) => at(r.home, x, y) || at(r.work, x, y))) {
      const index = camp.protectedCells.findIndex((p) => at(p, x, y));
      if (camp.kind === 'derby') {
        if (index === 8 || index === 15) return prop('bucket');
        if (index === 10 || index === 17) return prop('tackle');
      } else if (index === 4) return prop('crate');
      else if (index === 7) return prop(camp.kind === 'fishing' ? 'bucket' : 'firewood');
      else if (index === 12) return prop(camp.kind === 'fishing' ? 'tackle' : 'pelt');
    }
  }

  if (room.goblinCamp && inside(room.goblinCamp.safeArea, x, y)) {
    if (tile === 'L' && room.goblinCamp.fires.some((p) => at(p, x, y)))
      return prop('campfire', DIRT);
    if (tile === 'T' && room.goblinCamp.tents.some((p) => p.x + 1 === x && p.y === y))
      return prop('goblinTent', DIRT);
    if (tile === 'S') {
      const tent = room.goblinCamp.tents.find((p) => near({ x: p.x + 1, y: p.y + 1 }, x, y, 1, 1));
      if (tent) {
        if (x === tent.x && y === tent.y + 1) return prop('bedroll', DIRT);
        if (x === tent.x + 2 && y === tent.y + 1) return prop('crate', DIRT);
        return prop(null, DIRT);
      }
    }
    if (tile === 'E' && room.goblinCamp.tents.some((p) => p.x + 3 === x && p.y + 1 === y))
      return prop('crate');
  }

  if (room.tenguCamp) {
    const elder = room.tenguCamp.chieftain;
    if (tile === 'M') {
      const feather = room.tenguCamp.feathers.find(
        (p) =>
          (x === p.x && y === p.y + 1) || (Math.abs(x - p.x) <= 1 && y >= p.y + 2 && y <= p.y + 3),
      );
      if (feather) {
        if (x === feather.x && y === feather.y + 1) return prop('tenguTent', STONE);
        if (x === feather.x - 1 && y === feather.y + 2) return prop('bedroll', STONE);
        if (x === feather.x + 1 && y === feather.y + 2) return prop('crate', STONE);
        return prop(null, STONE);
      }
    }
    if (
      tile === 'L' &&
      ((x === elder.x - 1 && y === elder.y + 1) || (x === elder.x + 2 && y === elder.y + 2))
    )
      return prop('campfire', STONE);
  }

  const mc = room.snakeMcDonalds;
  const canes = room.snakeCanes;
  const restaurant = mc ?? canes;
  if (restaurant && inside(restaurant.bounds, x, y)) {
    const b = restaurant.bounds;
    const lx = x - b.left;
    const ly = y - b.top;
    if (mc && at(mc.toilet, x, y) && tile === 'R') return prop('toilet', STONE);
    if (at(restaurant.cashier, x, y) && (tile === 'C' || tile === 'V')) return prop(null, STONE);
    if (ly === 1 && lx >= 2 && lx < 7 && (tile === 'M' || tile === 'V')) {
      if (lx === 4) return prop(mc ? 'signMc' : 'signCanes', STONE);
      return prop(lx === 2 || lx === 6 ? 'menuBoard' : null, STONE);
    }
    if (tile === 'T' && ly !== b.height - 2) {
      return prop(canes && (ly === 6 || ly === 9) ? 'chair' : 'table', STONE);
    }
    if (tile === 'K') return prop(lx % 2 ? 'stove' : 'sink', STONE);
    if (tile === 'E') {
      const floor = mc
        ? ly >= 8 && lx >= 11
          ? 0xb8bcb7
          : (lx + ly) % 2 === 0
            ? 0xb7ab96
            : 0xada18e
        : (lx + ly) % 2 === 0
          ? 0xa88c69
          : 0x9f835f;
      if (ly === 2 && lx === 5) return prop('register', floor);
      if (ly === 2 && lx === 8) return prop('fridge', floor);
      if (mc && ly === 2 && lx === 10) return prop('stove', floor);
      if (mc && ly === 9 && lx === 12) return prop('sink', floor);
      if (ly === 10 && lx === 2) return prop('trash', floor);
      if (mc && (ly === 6 || ly === 8)) {
        if (lx === 3 || lx === 7) return prop('table', floor);
        if (lx === 2 || lx === 4 || lx === 6 || lx === 8) return prop('chair', floor);
      }
      if (canes && (ly === 5 || ly === 8) && lx === 4) return prop('chair', floor);
      return prop(null, floor);
    }
  }

  const farm = room.lavenderFarm;
  if (farm && tile === 'L' && farm.rows.some((p) => at(p, x, y))) return prop('lavender', DIRT);
  if (room.cheeseShop && near(room.cheeseShop.shopCenter, x, y, 5, 4) && tile === 'C')
    return prop('cheese', WOOD);

  if (room.shrine && near(room.shrine.maiden, x, y, 12, 12)) {
    if (tile === 'T') return prop('torii', STONE);
    if (tile === 'F') return prop('offering', STONE);
    if (tile === 'S') return prop('rope', STONE);
  }
  if (room.ramenStand && near(room.ramenStand.chef, x, y, 7, 5)) {
    if (tile === 'R') return prop('ramen', WOOD);
    if (tile === 'E' && x === room.ramenStand.chef.x - 1 && y === room.ramenStand.chef.y + 1)
      return prop('lantern');
  }

  const pond = room.koiPond;
  if (pond && near(pond.center, x, y, 6, 5)) {
    if (tile === 'L' && pond.waterTiles.some((p) => near(p, x, y, 1)))
      return prop('shoreStone', room.backgroundColor);
    if (tile === '~' || tile === 'K') {
      const count = Math.min(3, pond.waterTiles.length);
      for (let i = 0; i < count; i += 1) {
        if (at(pond.waterTiles[Math.floor(((i + 0.5) * pond.waterTiles.length) / count)], x, y))
          return prop('koi', tile === 'K' ? 0x2d7fb8 : undefined);
      }
      if (tile === 'K') return prop(null, 0x2d7fb8);
    }
  }

  const motel = room.motelPool;
  if (motel && near(motel.center, x, y, 10, 8)) {
    if ((tile === '~' || tile === 'O') && motel.waterTiles.some((p) => at(p, x, y))) {
      // A dry pool is concrete, not a collection of legacy boat tiles.
      return prop(
        at(motel.waterTiles[0], x, y) ? 'poolLadder' : null,
        tile === 'O' ? 0x87999c : undefined,
      );
    }
    if (tile === 'N') return prop(x === motel.clerk.x ? 'signDiner' : null, STONE);
    if (tile === 'E' && x === motel.maintenance.x + 1 && y === motel.maintenance.y)
      return prop('chair');
  }
  if (
    room.billboardOracle &&
    tile === 'N' &&
    (room.layout[y]?.[x - 1] === '#' || room.layout[y - 1]?.[x] === '#')
  )
    return prop('billboard', room.backgroundColor);

  const tapas = room.mosaicCoast?.tapasBar;
  if (tapas && tile === 'p' && tapas.tableCells.some((p) => at(p, x, y)))
    return prop('tapasTable', 0xf2e8d6);
  if (tapas && tile === 'p' && y === 8 && x >= 17 && x <= 27)
    return prop(x === 19 || x === 24 ? 'tapasPlate' : 'counter', 0xf2e8d6);

  if (room.archetypeId === 'onsen-village' && tile === 'O') {
    const cx = Math.floor((room.layout[0]?.length ?? 0) / 2);
    const cy = Math.floor(room.layout.length / 2);
    if (near({ x: cx, y: cy }, x, y, 4))
      return prop(x === cx && y === cy ? 'hotSpring' : null, 0x69a5ab);
  }
  if (room.cave?.templateId === 'fossilDigSite' && tile === '.') {
    const cx = Math.floor((room.layout[0]?.length ?? 0) / 2);
    if ((x === cx - 5 && y === 7) || (x === cx + 5 && y === 11)) return prop('fossil', DIRT);
    if (x === cx - 6 && y === 13) return prop('toolbox', DIRT);
  }
  if (
    room.cave?.templateId === 'shrineOfBadProbability' &&
    !room.shrine &&
    tile === 'S' &&
    x === Math.floor((room.layout[0]?.length ?? 0) / 2) &&
    y === 7
  )
    return prop('altar', STONE);

  if (room.garage && inside(room.garage.bounds, x, y)) {
    if (tile === 'C') return prop('toolbox', METAL);
    if (tile === 'K') return prop('tire', METAL);
    if (tile === 'T') return prop('workbench', METAL);
    if (tile === 'E') return prop(null, (x + y) % 3 === 0 ? 0x95958d : 0x919189);
  }
  if (room.molemanDigSite && inside(room.molemanDigSite.bounds, x, y)) {
    if (tile === 'D') return prop('digPit', DIRT);
    if (tile === 'C') return prop('crate', DIRT);
    if (tile === 'K') return prop('toolbox', DIRT);
    if (tile === 'L') return prop('lantern', DIRT);
    if (tile === 'W' || tile === 'T') return prop(null, DIRT);
  }

  if (room.village && inside(room.village.safeArea, x, y)) {
    if (tile === 'L') return prop('lantern', STONE);
    if (tile === 'E') {
      const village = room.village;
      const dx = x - village.safeArea.left;
      const dy = y - village.safeArea.top;
      if (!village.residents.some((p) => at(p, x, y)) && !at(village.shopkeeper, x, y)) {
        if (dx === 1 && dy === 6) return prop(village.archetype === 'farming' ? 'hay' : 'barrel');
        if (dx === 16 && dy === 7) return prop(village.archetype === 'fishing' ? 'net' : 'bench');
      }
    }
  }

  if (room.allNiteDiner && near(room.allNiteDiner.cook, x, y, 7, 5)) {
    if (tile === 'R') return prop('table', STONE);
    if (tile === 'P') return prop('chair', STONE);
    if (tile === 'L') return prop('lantern', STONE);
    if (tile === 'F') return prop('stove', STONE);
    if (tile === 'N') return prop(x === room.allNiteDiner.cook.x ? 'signDiner' : null, STONE);
  }
  if (room.fireworkStand && near(room.fireworkStand.vendor, x, y, 10, 5)) {
    if (tile === 'F') return prop('fireworks', STONE);
    if (tile === 'P') return prop('crate', STONE);
    if (tile === 'L') return prop('lantern', STONE);
  }
  if (room.jackalopeLodge && near(room.jackalopeLodge.elder, x, y, 8, 7)) {
    if (tile === 'M') return prop('table', WOOD);
    if (tile === 'F') return prop('bench', WOOD);
    if (tile === 'L') return prop('campfire', WOOD);
    if (tile === 'P') return prop('antlers', WOOD);
  }
  if (room.roadsideMonument && near(room.roadsideMonument.docent, x, y, 12, 8)) {
    if (tile === 'L') return prop('lantern', STONE);
    if (tile === 'N' || tile === 'M') return prop('plaque', STONE);
    if (tile === 'P') return prop('flag', STONE);
  }
  if (room.gridironYard && near(room.gridironYard.coach, x, y, 16, 20)) {
    if (tile === 'L') return prop('lantern', STONE);
    if (tile === 'N') return prop('scoreboard', STONE);
  }
  if (
    room.roadCrew &&
    tile === '.' &&
    y === room.roadCrew.ranger.y &&
    Math.abs(x - room.roadCrew.ranger.x) === 1
  )
    return prop('cone');

  if (room.town && !room.layer) {
    const district = room.town.districtByRoomId[room.id];
    if (!room.town.modularPlan && tile === 'P' && district === 'residentialStreet') {
      const width = room.layout[y].length;
      const centerY = Math.floor(room.layout.length / 2);
      const upper = y === 3 && ((x >= 2 && x <= 13) || (x >= width - 14 && x <= width - 3));
      const lower =
        y === centerY + 5 && ((x >= 3 && x <= 12) || (x >= width - 13 && x <= width - 4));
      if (upper || lower) return prop('lowFence', STONE);
    }
    const building = room.town.buildings.find(
      (b) => b.roomId === room.id && inside(b.bounds, x, y),
    );
    if (building && tile === 'R') return prop('window', STONE);
    if (room.town.modularPlan && building && tile === 'S') return prop(null, STONE);
    // Exterior building fill remains an abstract footprint, not rows of furniture.
    if (building && tile === 'M') {
      const signs: Partial<Record<typeof building.kind, StructurePropVariant>> = {
        generalStore: 'crate',
        weaponShop: 'toolbox',
        gardenCenter: 'lavender',
        barberShop: 'chair',
        butcherShop: 'meat',
        potionMaker: 'potion',
        mapper: 'map',
        wizardShop: 'book',
        townHall: 'documents',
        tavern: 'barrel',
      };
      const sign = signs[building.kind];
      if (sign) return prop(sign, STONE);
    }
    if (building && tile === 'F' && building.kind === 'butcherShop') return prop('meat', STONE);
    if (building && tile === 'P' && building.kind === 'potionMaker') return prop('potion', STONE);
  }

  const template = room.layer?.templateId;
  if (template) {
    if (tile === 'A') return prop('counter', WOOD);
    if (template === 'tavern' || template === 'inn') {
      if (tile === 'R') return prop('table', WOOD);
      if (tile === 'F') return prop('barrel', WOOD);
    }
    if (tile === 'M' || tile === 'S') {
      if (template === 'gardenCenter') return prop(tile === 'M' ? 'bucket' : 'lavender', WOOD);
      if (template === 'barberShop') return prop(tile === 'M' ? 'sink' : 'chair', WOOD);
      if (template === 'weaponShop') return prop(tile === 'M' ? 'toolbox' : 'workbench', WOOD);
    }
    if (template === 'generalStore' && tile === 'M') return prop('crate', WOOD);
    if (template === 'generalStore' && tile === 'S') return prop('bookshelf', WOOD);
    if (template === 'butcherShop') {
      if (tile === 'F') return prop('meat', WOOD);
      if (tile === 'R') return prop('table', WOOD);
    }
    if (template === 'potionMaker' || template === 'wizardShop') {
      if (tile === 'L' || tile === 'K')
        return prop(template === 'potionMaker' ? 'potion' : 'crystal', WOOD);
      if (tile === 'M' || tile === 'S') return prop('book', WOOD);
    }
    if (template === 'mapper' && (tile === 'M' || tile === 'S' || tile === 'P'))
      return prop('map', WOOD);
    if (template === 'townHall' && (tile === 'M' || tile === 'S')) return prop('documents', WOOD);
    if (template === 'residentialHome' && tile === 'R') return prop('table', WOOD);
    if (template === 'residentialHome' && tile === 'S') return prop('bookshelf', WOOD);
    if (template === 'thievesGuild' && tile === 'M') return prop('chest', WOOD);
  }
  const relief = room.temperatureReliefs?.find((p) => at(p, x, y));
  if (relief && tile === '.') {
    return prop(
      relief.kind === 'warm' ? 'brazier' : relief.kind === 'onsen' ? 'hotSpring' : 'coolWater',
    );
  }
  if (
    room.questGiver &&
    !room.village &&
    !room.town &&
    !room.shrine &&
    !room.roadsideMonument &&
    !room.jackalopeLodge &&
    !room.lavenderFarm &&
    !room.cheeseShop &&
    tile === 'W' &&
    near(room.questGiver, x, y, 3, 2)
  ) {
    const dx = x - room.questGiver.x;
    const dy = y - room.questGiver.y;
    if (dx === -2 && dy === -2) return prop('bookshelf');
    if (dx === 2 && dy === -2) return prop('bedroll');
    if (dx === -2 && dy === 1) return prop('table');
    if (dx === 2 && dy === 1) return prop('candle');
  }
  if (room.archetypeId === 'tatami-dojo' && tile === 'E')
    return prop(null, (x + Math.floor(y / 2)) % 2 === 0 ? 0xb6aa77 : 0xaca16e);
  return undefined;
}

/** Structural walls retain their authoritative full-square silhouette. */
export function structureBarrierMaterial(
  room: RoomSnapshot,
  x: number,
  y: number,
): 'brick' | 'metal' | 'counter' | undefined {
  if (room.layout[y]?.[x] !== '#') return undefined;
  if (
    room.wizardTower ||
    room.ruins?.some((site) => site.condition !== 'cleared' && inside(site.bounds, x, y)) ||
    room.ruinedTown
  )
    return 'brick';
  const restaurant = room.snakeMcDonalds ?? room.snakeCanes;
  if (restaurant && inside(restaurant.bounds, x, y)) {
    const lx = x - restaurant.bounds.left;
    const ly = y - restaurant.bounds.top;
    if (lx >= 1 && lx <= 6 && (ly === 3 || ly === 4)) return 'counter';
    return 'brick';
  }
  if (room.garage && inside(room.garage.bounds, x, y)) return 'metal';
  return undefined;
}

// Generated decoration maps are immutable after publication; demolition replaces the map.
const ruinDecorationSignatures = new WeakMap<
  NonNullable<RoomSnapshot['ruinDecorations']>,
  string
>();
function ruinDecorationSignature(room: RoomSnapshot): string | undefined {
  const decorations = room.ruinDecorations;
  if (!decorations) return undefined;
  const cached = ruinDecorationSignatures.get(decorations);
  if (cached !== undefined) return cached;
  const signature = JSON.stringify(decorations);
  ruinDecorationSignatures.set(decorations, signature);
  return signature;
}

/** Include only authored decoration inputs, not mutable inventories, NPC mood or time. */
export function roomDecorationSignature(room: RoomSnapshot): string {
  const town =
    room.town && !room.layer
      ? [
          room.town.districtByRoomId[room.id],
          room.town.buildings.filter((b) => b.roomId === room.id).map((b) => [b.kind, b.bounds]),
          room.town.modularPlan?.features.filter((feature) => feature.roomId === room.id),
          room.town.modularPlan?.landmark,
        ]
      : undefined;
  const fields = [
    ruinDecorationSignature(room),
    room.ruins?.map((site) => [site.id, site.kind, site.bounds, site.condition]),
    room.ruinedTown?.id,
    room.townPerimeter ? true : undefined,
    room.wizardTower?.floor,
    room.wildernessCamp,
    room.goblinCamp,
    room.tenguCamp,
    room.snakeMcDonalds,
    room.snakeCanes,
    room.lavenderFarm,
    room.cheeseShop,
    room.shrine,
    room.ramenStand,
    room.koiPond,
    room.motelPool,
    room.billboardOracle?.signPainter,
    room.garage?.bounds,
    room.molemanDigSite?.bounds,
    room.village && [
      room.village.safeArea,
      room.village.archetype,
      room.village.residents,
      room.village.shopkeeper,
    ],
    room.allNiteDiner?.cook,
    room.fireworkStand?.vendor,
    room.jackalopeLodge?.elder,
    room.roadsideMonument?.docent,
    room.gridironYard?.coach,
    room.roadCrew?.ranger,
    room.questGiver && [room.questGiver.x, room.questGiver.y],
    room.rollercoasterStation && [
      room.rollercoasterStation.entranceX,
      room.rollercoasterStation.entranceY,
    ],
    room.mosaicCoast?.tapasBar?.tableCells,
    room.temperatureReliefs,
    room.layer?.templateId,
    room.cave?.templateId,
    [
      'tatami-dojo',
      'onsen-village',
      'cherry-garden',
      'bamboo-thicket',
      'shrine-courtyard',
    ].includes(room.archetypeId ?? '')
      ? room.archetypeId
      : undefined,
    room.bulletTrainStation && [
      room.bulletTrainStation.entranceX,
      room.bulletTrainStation.entranceY,
      room.bulletTrainStation.decorations,
    ],
    town,
  ];
  return fields.some((field) => field !== undefined) ? JSON.stringify(fields) : '';
}

/** Identical inset material marks in the runtime and developer atlas. */
export function structureBarrierMarks(
  material: NonNullable<ReturnType<typeof structureBarrierMaterial>>,
  cell: number,
): ReadonlyArray<{
  x: number;
  y: number;
  width: number;
  height: number;
  color: number;
  alpha: number;
}> {
  const inset = Math.max(2, Math.round(cell * 0.125));
  const half = Math.floor(cell / 2);
  const mark = (
    x: number,
    y: number,
    width: number,
    height: number,
    color = 0xffffff,
    alpha = 0.12,
  ) => ({ x, y, width: Math.max(1, width), height: Math.max(1, height), color, alpha });
  if (cell < 8) return [];
  if (material === 'brick')
    return [
      mark(inset, half, cell - inset * 2, 1),
      mark(Math.floor(cell * 0.35), inset, 1, half - inset),
      mark(Math.floor(cell * 0.65), half, 1, half - inset),
    ];
  if (material === 'counter')
    return [
      mark(inset, inset, cell - inset * 2, Math.max(1, half - inset), 0xf2d2a2, 0.16),
      mark(inset, half, cell - inset * 2, 1, 0xffffff, 0.16),
    ];
  return [
    mark(inset, inset, cell - inset * 2, 1),
    mark(inset, cell - inset - 2, 2, 2),
    mark(cell - inset - 2, cell - inset - 2, 2, 2),
  ];
}
