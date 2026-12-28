import { describe, expect, it } from 'vitest';
import { createRng } from '../../../core/rng.js';
import { defaultGameConfig } from '../../../config/gameConfig.js';
import { isSolidTile } from '../../../world/tiles.js';
import { tryPlaceSnakeMcDonalds } from '../../../world/snakeMcDonalds.js';
import { tryPlaceSnakeCanes } from '../../../world/snakeCanes.js';
import { tryPlaceWildernessCamp } from '../../../world/wildernessCamp.js';
import { tryPlaceLavenderFarm } from '../../../world/lavenderFarm.js';
import { tryPlaceCheeseShop } from '../../../world/cheeseShop.js';
import { tryPlaceKoiPond } from '../../../world/koiPond.js';
import { tryPlaceTenguCamp } from '../../../world/tenguCamp.js';
import { tryPlaceGoblinCamp } from '../../../world/goblinCamp.js';
import { generateCave } from '../../../caves/caveGenerator.js';
import type { RoomSnapshot } from '../../../world/types.js';
import {
  STRUCTURE_PROP_PATTERNS,
  STRUCTURE_PROP_VARIANTS,
  drawStructureProp,
} from '../../spriteRecipes/structurePropArt.js';
import { furnitureVariantForTile } from '../../spriteRecipes/furnitureRecipe.js';
import {
  roomDecorationAt,
  roomDecorationSignature,
  structureBarrierMarks,
  structureBarrierMaterial,
} from '../roomDecoration.js';
import { resolveRenderTile } from '../tileVisualResolver.js';
import { PresentationRoomCache } from '../worldPresentationBuilder.js';

const grid = defaultGameConfig.grid;

function blank(): string[][] {
  return Array.from({ length: grid.rows }, () => Array<string>(grid.cols).fill('.'));
}

function roomWith(layout: string[][], fields: Partial<RoomSnapshot> = {}): RoomSnapshot {
  return {
    id: '10,10,0',
    layout: layout.map((row) => row.join('')),
    biomeId: 'verdigris-basin',
    biomeTitle: 'Test room',
    backgroundColor: 0x52634a,
    wallColor: 0x303c2b,
    wallOutlineColor: 0x202b1d,
    portals: [],
    ...fields,
  };
}

function decorations(room: RoomSnapshot) {
  return room.layout.flatMap((row, y) =>
    [...row].map((tile, x) => ({ tile, x, y, decoration: roomDecorationAt(room, x, y) })),
  );
}

describe('semantic structure decorations', () => {
  it('draws a real tent and fire in an authored wilderness camp without changing tiles', () => {
    const layout = blank();
    const camp = tryPlaceWildernessCamp(
      layout,
      '10,10,0',
      'verdigris-basin',
      () => 0.12,
      new Set(),
    );
    expect(camp?.kind).toBe('hunting');
    const room = roomWith(layout, { wildernessCamp: camp });
    const before = [...room.layout];
    const cells = decorations(room);
    expect(cells.find((cell) => cell.tile === 'T')?.decoration?.variant).toBe('tent');
    expect(cells.find((cell) => cell.tile === 'L')?.decoration?.variant).toBe('campfire');
    expect(room.layout).toEqual(before);
    expect(cells.filter((cell) => cell.decoration).every((cell) => !isSolidTile(cell.tile))).toBe(
      true,
    );
  });

  it('uses restaurant metadata rather than guessing from toilet and cashier characters', () => {
    const layout = blank();
    const mc = tryPlaceSnakeMcDonalds(layout, grid, createRng('restaurant-decoration'))!;
    expect(mc).not.toBeNull();
    const room = roomWith(layout, { snakeMcDonalds: mc });
    expect(roomDecorationAt(room, mc.toilet.x, mc.toilet.y)?.variant).toBe('toilet');
    expect(roomDecorationAt(room, mc.cashier.x, mc.cashier.y)?.variant).toBeNull();
    expect(roomDecorationAt(room, mc.bounds.left + 4, mc.bounds.top + 1)?.variant).toBe('signMc');
    expect(structureBarrierMaterial(room, mc.bounds.left, mc.bounds.top)).toBe('brick');
    expect(isSolidTile(room.layout[mc.bounds.top][mc.bounds.left])).toBe(true);
    expect(furnitureVariantForTile('R')).toBe('gardenReady');

    const ordinary = roomWith(layout);
    expect(roomDecorationAt(ordinary, mc.toilet.x, mc.toilet.y)).toBeUndefined();
    expect(roomDecorationAt(ordinary, mc.cashier.x, mc.cashier.y)).toBeUndefined();
  });

  it('uses Japan archetype context without remapping legacy glyphs globally', () => {
    const layout = blank();
    layout[0][0] = 'C';
    layout[0][1] = 'B';
    layout[0][2] = 'T';
    const jadeFields = { biomeId: 'jade-peak-province' } as const;
    const cherry = roomWith(layout, { ...jadeFields, archetypeId: 'cherry-garden' });
    const bamboo = roomWith(layout, { ...jadeFields, archetypeId: 'bamboo-thicket' });
    const shrine = roomWith(layout, { ...jadeFields, archetypeId: 'shrine-courtyard' });
    expect(roomDecorationAt(cherry, 0, 0)?.variant).toBe('cherryTree');
    expect(roomDecorationAt(bamboo, 1, 0)?.variant).toBe('bamboo');
    expect(roomDecorationAt(shrine, 2, 0)?.variant).toBe('torii');

    const ordinary = roomWith(layout);
    expect(roomDecorationAt(ordinary, 0, 0)).toBeUndefined();
    expect(furnitureVariantForTile('C')).toBe('couch');
  });

  it('does not turn Cane’s sign into a cave entrance in either visual mode', () => {
    const layout = blank();
    const canes = tryPlaceSnakeCanes(layout, grid, createRng('canes-decoration'))!;
    expect(canes).not.toBeNull();
    const room = roomWith(layout, { snakeCanes: canes });
    const x = canes.bounds.left + 4;
    const y = canes.bounds.top + 1;
    expect(roomDecorationAt(room, x, y)?.variant).toBe('signCanes');
    expect(roomDecorationAt(room, canes.cashier.x, canes.cashier.y)?.variant).toBeNull();
    const projected = resolveRenderTile(room, 'V', x + grid.cols, y, x, y);
    expect(projected.floor.color).toBe(roomDecorationAt(room, x, y)?.floor);
    expect(projected.wall).toBeUndefined();
    expect(roomDecorationAt(room, canes.bounds.left + 2, canes.bounds.top + 5)?.variant).toBe(
      'table',
    );
  });

  it('restores lavender and cheese without remapping house lamps or couches', () => {
    const farmLayout = blank();
    const farm = tryPlaceLavenderFarm(farmLayout, grid, createRng('lavender-decoration'))!;
    expect(farm).not.toBeNull();
    const farmRoom = roomWith(farmLayout, { lavenderFarm: farm });
    const visibleRows = farm.rows.filter((p) => farmRoom.layout[p.y][p.x] === 'L');
    expect(visibleRows.length).toBeGreaterThan(0);
    for (const p of visibleRows) {
      expect(roomDecorationAt(farmRoom, p.x, p.y)?.variant).toBe('lavender');
    }
    const shopLayout = blank();
    const shop = tryPlaceCheeseShop(shopLayout, grid, createRng('cheese-decoration'))!;
    expect(shop).not.toBeNull();
    const shopRoom = roomWith(shopLayout, { cheeseShop: shop });
    const shelves = decorations(shopRoom).filter((cell) => cell.tile === 'C');
    expect(shelves.length).toBeGreaterThan(0);
    expect(shelves.every((cell) => cell.decoration?.variant === 'cheese')).toBe(true);
    expect(furnitureVariantForTile('L')).toBe('lamp');
    expect(furnitureVariantForTile('C')).toBe('couch');
  });

  it('projects koi on actual water rather than replacing liquid with kitchen tiles', () => {
    const layout = blank();
    const pond = tryPlaceKoiPond(layout, grid, createRng('koi-decoration'))!;
    expect(pond).not.toBeNull();
    const room = roomWith(layout, { koiPond: pond });
    expect(pond.waterTiles.every((p) => room.layout[p.y][p.x] === '~')).toBe(true);
    const fish = decorations(room).filter((cell) => cell.decoration?.variant === 'koi');
    expect(fish.length).toBe(Math.min(3, pond.waterTiles.length));
    expect(fish.every((cell) => cell.tile === '~')).toBe(true);
  });

  it('keeps ordinary and temporary barriers out of the decorative sprite layer', () => {
    const room = roomWith([['#', '%', 'x', 'h', 'u', 'W']]);
    for (const x of [0, 1, 2, 3, 4]) {
      expect(isSolidTile(room.layout[0][x])).toBe(true);
      expect(roomDecorationAt(room, x, 0)).toBeUndefined();
    }
    expect(structureBarrierMaterial(room, 0, 0)).toBeUndefined();
  });

  it('restores every generated faction tent and only the authored fire locations', () => {
    const goblinLayout = blank();
    const goblin = tryPlaceGoblinCamp(goblinLayout, grid, createRng('goblin-decorations'))!;
    expect(goblin).not.toBeNull();
    const goblinRoom = roomWith(goblinLayout, { goblinCamp: goblin });
    for (const tent of goblin.tents) {
      expect(roomDecorationAt(goblinRoom, tent.x + 1, tent.y)?.variant).toBe('goblinTent');
    }
    for (const fire of goblin.fires) {
      expect(roomDecorationAt(goblinRoom, fire.x, fire.y)?.variant).toBe('campfire');
    }

    const tenguLayout = blank();
    const tengu = tryPlaceTenguCamp(tenguLayout, grid, createRng('tengu-decorations'))!;
    expect(tengu).not.toBeNull();
    const tenguRoom = roomWith(tenguLayout, { tenguCamp: tengu });
    const cells = decorations(tenguRoom);
    expect(cells.filter((cell) => cell.decoration?.variant === 'tenguTent')).toHaveLength(3);
    expect(cells.filter((cell) => cell.decoration?.variant === 'campfire')).toHaveLength(2);
    expect(
      cells.filter((cell) => cell.tile === 'M').every((cell) => cell.decoration !== undefined),
    ).toBe(true);
  });

  it('suppresses the rollercoaster entrance couch but not nearby real furniture', () => {
    const layout = blank();
    layout[4][4] = 'C';
    layout[4][5] = 'C';
    const room = roomWith(layout, {
      rollercoasterStation: {
        entranceX: 4,
        entranceY: 4,
        stationId: 'coaster-test',
        used: false,
        destinations: [],
        trackSegments: [],
        stationName: 'Test coaster',
        theme: 'thunder-ridge',
      },
    });
    expect(roomDecorationAt(room, 4, 4)?.variant).toBeNull();
    expect(roomDecorationAt(room, 5, 4)).toBeUndefined();
    expect(furnitureVariantForTile('C')).toBe('couch');
  });

  it('changes the decoration cache key when metadata changes but not when inventory changes', () => {
    const layout = blank();
    const mc = tryPlaceSnakeMcDonalds(layout, grid, createRng('cache-decorations'))!;
    const room = roomWith(layout, { snakeMcDonalds: mc });
    const before = roomDecorationSignature(room);
    room.apple = { x: 2, y: 2 };
    expect(roomDecorationSignature(room)).toBe(before);
    room.snakeMcDonalds = { ...mc, toilet: { x: mc.toilet.x - 1, y: mc.toilet.y } };
    expect(roomDecorationSignature(room)).not.toBe(before);
    expect(roomDecorationSignature(roomWith(blank()))).toBe('');
  });

  it('keeps restaurant counters solid and material marks inside their existing outlines', () => {
    const layout = blank();
    const mc = tryPlaceSnakeMcDonalds(layout, grid, createRng('barrier-decorations'))!;
    const room = roomWith(layout, { snakeMcDonalds: mc });
    const x = mc.bounds.left + 2;
    const y = mc.bounds.top + 3;
    expect(isSolidTile(room.layout[y][x])).toBe(true);
    expect(structureBarrierMaterial(room, x, y)).toBe('counter');
    expect(roomDecorationAt(room, x, y)).toBeUndefined();
    expect(resolveRenderTile(room, '#', x, y).occludesVision).toBe(true);
    for (const material of ['brick', 'metal', 'counter'] as const) {
      for (const size of [8, 12, 24, 48]) {
        expect(
          structureBarrierMarks(material, size).every(
            (mark) =>
              mark.x >= 2 &&
              mark.y >= 2 &&
              mark.x + mark.width < size &&
              mark.y + mark.height < size &&
              mark.alpha <= 0.16,
          ),
        ).toBe(true);
      }
    }
  });

  it('preserves constructed-wall occlusion when the underlying tile has a prop', () => {
    const layout = blank();
    const mc = tryPlaceSnakeMcDonalds(layout, grid, createRng('wall-over-prop'))!;
    const room = roomWith(layout, { snakeMcDonalds: mc });
    const { x, y } = mc.toilet;
    const tile = resolveRenderTile(room, '#', x, y);
    expect(tile.occludesVision).toBe(true);
    expect(tile.wall).toBeDefined();
  });

  it('uses real cave generation for fossil and shrine landmarks', () => {
    const args = {
      caveId: 'cave:decoration-test',
      parentRoomId: '10,10,0',
      worldSeed: 'decoration-test',
      returnPosition: { x: 2, y: 2 },
      grid,
    };
    const fossil = generateCave({ ...args, templateId: 'fossilDigSite' }).room;
    const cells = decorations(fossil);
    expect(cells.filter((cell) => cell.decoration?.variant === 'fossil')).toHaveLength(2);
    expect(cells.filter((cell) => cell.decoration?.variant === 'toolbox')).toHaveLength(1);
    const shrine = generateCave({ ...args, templateId: 'shrineOfBadProbability' }).room;
    expect(
      decorations(shrine).some(
        (cell) => cell.decoration?.variant === 'altar' || cell.decoration?.variant === 'torii',
      ),
    ).toBe(true);
    expect(shrine.layout[shrine.cave!.exit.y][shrine.cave!.exit.x]).toBe(
      fossil.layout[fossil.cave!.exit.y][fossil.cave!.exit.x],
    );
  });

  it('reuses first-person furniture descriptors and invalidates them on a layout revision', () => {
    const layout = blank();
    layout[4][4] = 'C';
    layout[4][5] = 'C';
    const room = roomWith(layout, {
      rollercoasterStation: {
        entranceX: 4,
        entranceY: 4,
        stationId: 'coaster-cache',
        used: false,
        destinations: [],
        trackSegments: [],
        stationName: 'Test coaster',
        theme: 'thunder-ridge',
      },
    });
    const placement = {
      roomId: room.id,
      offsetX: 0,
      offsetY: 0,
      width: grid.cols,
      height: grid.rows,
    };
    const cache = new PresentationRoomCache();
    const first = cache.get(room, placement, []);
    const furniture = cache.furnitureFor(room.id);
    expect(furniture?.find((item) => item.x === 4 && item.y === 4)?.variant).toBe(
      'coasterEntrance',
    );
    expect(furniture?.find((item) => item.x === 5 && item.y === 4)?.variant).toBe('couch');
    expect(cache.get(room, placement, [])).toBe(first);
    expect(cache.furnitureFor(room.id)).toBe(furniture);

    room.layout[4] = room.layout[4].substring(0, 5) + '#' + room.layout[4].substring(6);
    expect(cache.get(room, placement, [])).not.toBe(first);
    expect(cache.furnitureFor(room.id)).not.toBe(furniture);
    expect(cache.furnitureFor(room.id)?.some((item) => item.x === 5 && item.y === 4)).toBe(false);
  });

  it('uses transit decoration metadata in first person without putting props inside walls', () => {
    const layout = blank();
    layout[4][4] = '@';
    layout[4][6] = '#';
    const room = roomWith(layout, {
      bulletTrainStation: {
        entranceX: 4,
        entranceY: 4,
        stationId: 'train-cache',
        used: false,
        destinations: [],
        decorations: [
          { type: 'ticket-booth', x: 5, y: 4 },
          { type: 'lantern', x: 6, y: 4, color: 0xffdd77 },
          { type: 'bench', x: 3, y: 4, facing: 'north' },
        ],
      },
    });
    const placement = {
      roomId: room.id,
      offsetX: 32,
      offsetY: 0,
      width: grid.cols,
      height: grid.rows,
    };
    const cache = new PresentationRoomCache();
    cache.get(room, placement, []);
    const furniture = cache.furnitureFor(room.id);
    expect(furniture?.find((item) => item.x === 4 && item.y === 4)?.variant).toBe('trainEntrance');
    expect(furniture?.find((item) => item.x === 5 && item.y === 4)?.variant).toBe('ticketBooth');
    expect(furniture?.find((item) => item.x === 3 && item.y === 4)?.variant).toBe('bench');
    expect(furniture?.some((item) => item.x === 6 && item.y === 4)).toBe(false);
  });

  it('keeps every prop motif inside its single-cell footprint', () => {
    expect(STRUCTURE_PROP_VARIANTS.length).toBeGreaterThanOrEqual(50);
    for (const variant of STRUCTURE_PROP_VARIANTS) {
      const rows = STRUCTURE_PROP_PATTERNS[variant].split('/');
      expect(rows).toHaveLength(6);
      expect(rows.every((row) => row.length === 6 && /^[.owWdsShbBgGrRyYpPkfF]+$/.test(row))).toBe(
        true,
      );
      const draws: number[][] = [];
      const context = {
        fillStyle: '',
        imageSmoothingEnabled: true,
        fillRect: (...rect: number[]) => draws.push(rect),
      } as unknown as CanvasRenderingContext2D;
      drawStructureProp(context, variant, 24);
      expect(draws.length).toBeGreaterThan(0);
      expect(draws.every(([x, y, w, h]) => x > 0 && y > 0 && x + w < 24 && y + h < 24)).toBe(true);
    }
  });
});
