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
  return x >= bounds.left && x < bounds.left + bounds.width &&
    y >= bounds.top && y < bounds.top + bounds.height;
}

function near(point: Point, x: number, y: number, rx: number, ry = rx): boolean {
  return Math.abs(x - point.x) <= rx && Math.abs(y - point.y) <= ry;
}

function prop(variant: StructurePropVariant | null, floor?: number): RoomDecoration {
  return { variant, floor };
}

/**
 * Legacy layout characters are gameplay data, not globally unique art IDs.
 * Resolve their intended object using the authored structure and local position.
 * Never mutate the layout, RNG, safe-zone state or collision rules here.
 */
export function roomDecorationAt(room: RoomSnapshot, x: number, y: number): RoomDecoration | undefined {
  const tile = room.layout[y]?.[x];
  if (!tile || tile === '#' || tile === '%' || tile === 'G' || tile === 'v') return undefined;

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
    if (tile === 'L') return prop('campfire', DIRT);
    if (tile === 'T') return prop('goblinTent', DIRT);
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
    if (near(elder, x, y, 9, 8)) {
      if (tile === 'M') {
        const feather = room.tenguCamp.feathers.find((p) => near({ x: p.x, y: p.y + 2 }, x, y, 1, 1));
        if (feather) {
          if (x === feather.x && y === feather.y + 1) return prop('tenguTent', STONE);
          if (x === feather.x - 1 && y === feather.y + 2) return prop('bedroll', STONE);
          if (x === feather.x + 1 && y === feather.y + 2) return prop('crate', STONE);
          return prop(null, STONE);
        }
      }
      if (tile === 'L') return prop('campfire', STONE);
    }
  }

  const mc = room.snakeMcDonalds;
  const canes = room.snakeCanes;
  const restaurant = mc ?? canes;
  if (restaurant && inside(restaurant.bounds, x, y)) {
    const b = restaurant.bounds;
    const lx = x - b.left;
    const ly = y - b.top;
    if (mc && at(mc.toilet, x, y) && tile === 'R') return prop('toilet', STONE);
    if (at(restaurant.cashier, x, y) && (tile === 'C' || tile === 'V'))
      return prop(null, STONE);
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
        ? (ly >= 8 && lx >= 11 ? 0xb8bcb7 : (lx + ly) % 2 === 0 ? 0xb7ab96 : 0xada18e)
        : ((lx + ly) % 2 === 0 ? 0xa88c69 : 0x9f835f);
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
    if (tile === 'L') return prop('shoreStone', room.backgroundColor);
    if (tile === '~' || tile === 'K') {
      const count = Math.min(3, pond.waterTiles.length);
      for (let i = 0; i < count; i += 1) {
        if (at(pond.waterTiles[Math.floor((i + 0.5) * pond.waterTiles.length / count)], x, y))
          return prop('koi', tile === 'K' ? 0x2d7fb8 : undefined);
      }
      if (tile === 'K') return prop(null, 0x2d7fb8);
    }
  }

  const motel = room.motelPool;
  if (motel && near(motel.center, x, y, 10, 8)) {
    if ((tile === '~' || tile === 'O') && motel.waterTiles.some((p) => at(p, x, y))) {
      // A dry pool is concrete, not a collection of legacy boat tiles.
      return prop(at(motel.waterTiles[0], x, y) ? 'poolLadder' : null, tile === 'O' ? 0x87999c : undefined);
    }
    if (tile === 'N') return prop(x === motel.clerk.x ? 'signDiner' : null, STONE);
    if (tile === 'E' && x === motel.maintenance.x + 1 && y === motel.maintenance.y)
      return prop('chair');
  }
  if (room.billboardOracle && tile === 'N' &&
      (room.layout[y]?.[x - 1] === '#' || room.layout[y - 1]?.[x] === '#'))
    return prop('billboard', room.backgroundColor);

  if (room.garage && inside(room.garage.bounds, x, y)) {
    if (tile === 'C') return prop('toolbox', METAL);
    if (tile === 'K') return prop('tire', METAL);
    if (tile === 'T') return prop('workbench', METAL);
  }
  if (room.molemanDigSite && inside(room.molemanDigSite.bounds, x, y)) {
    if (tile === 'D') return prop('digPit', DIRT);
    if (tile === 'C') return prop('crate', DIRT);
    if (tile === 'K') return prop('toolbox', DIRT);
    if (tile === 'L') return prop('lantern', DIRT);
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
  if (room.roadCrew && tile === '.' && y === room.roadCrew.ranger.y &&
      Math.abs(x - room.roadCrew.ranger.x) === 1) return prop('cone');

  if (room.town && !room.layer) {
    const district = room.town.districtByRoomId[room.id];
    if (tile === 'P' && district === 'residentialStreet') {
      const width = room.layout[y].length;
      const centerY = Math.floor(room.layout.length / 2);
      const upper = y === 3 && ((x >= 2 && x <= 13) || (x >= width - 14 && x <= width - 3));
      const lower = y === centerY + 5 && ((x >= 3 && x <= 12) || (x >= width - 13 && x <= width - 4));
      if (upper || lower) return prop('lowFence', STONE);
    }
    if (tile === 'R' && room.town.buildings.some((b) => b.roomId === room.id && inside(b.bounds, x, y)))
      return prop('window', STONE);
  }

  const template = room.layer?.templateId;
  if (template) {
    if (tile === 'A') return prop('counter', WOOD);
    if (template === 'tavern' || template === 'inn') {
      if (tile === 'R') return prop('table', WOOD);
      if (tile === 'F') return prop('barrel', WOOD);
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
    if (template === 'townHall' && (tile === 'M' || tile === 'S'))
      return prop('documents', WOOD);
    if (template === 'residentialHome' && tile === 'R') return prop('table', WOOD);
    if (template === 'residentialHome' && tile === 'S') return prop('bookshelf', WOOD);
    if (template === 'thievesGuild' && tile === 'M') return prop('chest', WOOD);
  }
  if (room.questGiver && !room.village && !room.town && !room.shrine && !room.roadsideMonument &&
      !room.jackalopeLodge && !room.lavenderFarm && !room.cheeseShop &&
      tile === 'W' && near(room.questGiver, x, y, 3, 2)) {
    const dx = x - room.questGiver.x;
    const dy = y - room.questGiver.y;
    if (dx === -2 && dy === -2) return prop('bookshelf');
    if (dx === 2 && dy === -2) return prop('bedroll');
    if (dx === -2 && dy === 1) return prop('table');
    if (dx === 2 && dy === 1) return prop('candle');
  }
  return undefined;
}

/** Structural walls retain their authoritative full-square silhouette. */
export function structureBarrierMaterial(room: RoomSnapshot, x: number, y: number): 'brick' | 'metal' | undefined {
  const restaurant = room.snakeMcDonalds ?? room.snakeCanes;
  if (restaurant && inside(restaurant.bounds, x, y)) return 'brick';
  if (room.garage && inside(room.garage.bounds, x, y)) return 'metal';
  return undefined;
}
