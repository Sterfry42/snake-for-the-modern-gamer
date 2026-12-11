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
import type { RoomSnapshot } from '../../../world/types.js';
import {
  STRUCTURE_PROP_PATTERNS,
  STRUCTURE_PROP_VARIANTS,
  drawStructureProp,
} from '../../spriteRecipes/structurePropArt.js';
import { furnitureVariantForTile } from '../../spriteRecipes/furnitureRecipe.js';
import { roomDecorationAt, structureBarrierMaterial } from '../roomDecoration.js';
import { resolveRenderTile } from '../tileVisualResolver.js';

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
    expect(roomDecorationAt(room, mc.bounds.left + 4, mc.bounds.top + 1)?.variant).toBe(
      'signMc',
    );
    expect(structureBarrierMaterial(room, mc.bounds.left, mc.bounds.top)).toBe('brick');
    expect(isSolidTile(room.layout[mc.bounds.top][mc.bounds.left])).toBe(true);
    expect(furnitureVariantForTile('R')).toBe('gardenReady');

    const ordinary = roomWith(layout);
    expect(roomDecorationAt(ordinary, mc.toilet.x, mc.toilet.y)).toBeUndefined();
    expect(roomDecorationAt(ordinary, mc.cashier.x, mc.cashier.y)).toBeUndefined();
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

  it('keeps every prop motif inside its single-cell footprint', () => {
    expect(STRUCTURE_PROP_VARIANTS.length).toBeGreaterThanOrEqual(50);
    for (const variant of STRUCTURE_PROP_VARIANTS) {
      const rows = STRUCTURE_PROP_PATTERNS[variant].split('/');
      expect(rows).toHaveLength(6);
      expect(rows.every((row) => row.length === 6 && /^[.owWdsShbBgGrRyYpPk]+$/.test(row))).toBe(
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
      expect(draws.every(([x, y, w, h]) => x > 0 && y > 0 && x + w < 24 && y + h < 24)).toBe(
        true,
      );
    }
  });
});
