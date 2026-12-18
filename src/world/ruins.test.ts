import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../config/gameConfig.js';
import { createRng } from '../core/rng.js';
import { EnemyManager } from '../systems/enemies.js';
import { ConstructionState } from '../building/constructionState.js';
import { getStructureBlueprint, planStructureStamp } from '../building/structureBlueprint.js';
import { resolveSoilSubstrate } from '../farming/soilResolver.js';
import { roomDecorationAt } from '../ui/presentation/roomDecoration.js';
import { TerrainCanvas } from './generation/terrainCanvas.js';
import type { MultiRoomStructurePlacement } from './generation/multiRoomStructures.js';
import {
  getHumanTownConnections,
  getHumanTownEntranceRoomId,
  getHumanTownExitRoomIds,
  getHumanTownFootprint,
} from './generation/townStructureResolver.js';
import {
  attachWizardTowerEntrance,
  createWizardTowerFloor,
  wizardTowerFloorDoorTiles,
  clearRuinSite,
  ruinSiteAt,
  isRuinedTownPlacement,
  projectRuinedTown,
  ruinedTownBreach,
  tryPlaceWorldRuin,
  type StandaloneRuinKind,
} from './ruins.js';
import { getSafeZoneRules, getSpawnPolicy } from './safeZones.js';
import { createPhysicalHumanTown, createTownDistrictRoom, type TownDistrictKind } from './town.js';
import type { RoomSnapshot } from './types.js';
import type { LayerInstance } from '../layers/layerTypes.js';

const grid = defaultGameConfig.grid;
const palette = {
  biomeId: 'verdigris-basin' as const,
  biomeTitle: 'Test basin',
  backgroundColor: 0x52634a,
  wallColor: 0x303c2b,
  wallOutlineColor: 0x202b1d,
};

function blankRoom(id = '10,10,0', fill = '.'): RoomSnapshot {
  return { id, layout: new TerrainCanvas(grid, fill).toRows(), portals: [], ...palette };
}

function place(kind: StandaloneRuinKind, seed: string): RoomSnapshot {
  const canvas = new TerrainCanvas(grid);
  const context: Parameters<typeof tryPlaceWorldRuin>[0] = {
    roomId: '10,10,0',
    grid,
    canvas,
    layout: canvas.layout,
    spawnGuard: null,
    protectedCells: new Set(['0,0']),
  };
  expect(tryPlaceWorldRuin(context, seed, kind)).toBe(true);
  return {
    ...blankRoom(),
    layout: canvas.toRows(),
    ruins: context.ruins,
    ruinDecorations: context.ruinDecorations,
  };
}

const placement: MultiRoomStructurePlacement = {
  id: 'test-ruined-town',
  kind: 'humanTown',
  seed: 123,
  layoutId: 'modular-square',
  anchor: { x: 10, y: 10, z: 0 },
  bounds: { left: 10, top: 10, width: 6, height: 6, z: 0 },
};

describe('world ruins', () => {
  it('adds churches only on previously unused rolls in new worlds', () => {
    function generate(seed: string, version: number) {
      const canvas = new TerrainCanvas(grid);
      const context: Parameters<typeof tryPlaceWorldRuin>[0] = {
        roomId: '10,10,0',
        grid,
        canvas,
        layout: canvas.layout,
        spawnGuard: null,
        protectedCells: new Set<string>(),
      };
      tryPlaceWorldRuin(context, seed, undefined, version);
      return context.ruins?.[0];
    }
    // Rolls 100 and 17 respectively on this room.
    expect(generate('58', 4)).toBeUndefined();
    expect(generate('58', 5)).toMatchObject({ kind: 'church', condition: 'ruined' });
    expect(generate('8', 4)?.kind).toBe('church');
    expect(generate('8', 5)).toEqual(generate('8', 4));
  });

  it('fits every standalone structure into the real room grid deterministically', () => {
    const kinds: StandaloneRuinKind[] = ['house', 'fort', 'ancientTemple', 'church', 'wizardTower'];
    for (const kind of kinds) {
      for (let i = 0; i < 8; i += 1) {
        const seed = 'ruin-' + i;
        const room = place(kind, seed);
        expect(room).toEqual(place(kind, seed));
        expect(room.ruins?.[0]?.kind).toBe(kind);
        expect(room.layout.some((row) => row.includes('#'))).toBe(true);
        expect(room.layout[0][0]).toBe('.');
        expect(
          room.ruins?.[0]?.cells.every(
            ({ x, y }) => x >= 5 && x < grid.cols - 5 && y >= 5 && y < grid.rows - 5,
          ),
        ).toBe(true);
        for (const key of Object.keys(room.ruinDecorations ?? {})) {
          const [x, y] = key.split(',').map(Number);
          expect(room.layout[y][x]).toBe('.');
          expect(roomDecorationAt(room, x, y)).toBeDefined();
        }
      }
    }
  });

  it('does not overwrite existing terrain or protected cells', () => {
    const canvas = new TerrainCanvas(grid, '#');
    const context: Parameters<typeof tryPlaceWorldRuin>[0] = {
      roomId: '10,10,0',
      grid,
      canvas,
      layout: canvas.layout,
      spawnGuard: null,
    };
    expect(tryPlaceWorldRuin(context, 'blocked', 'church')).toBe(false);
    expect(canvas.toRows()).toEqual(new TerrainCanvas(grid, '#').toRows());
    const empty = new TerrainCanvas(grid);
    const protectedCells = new Set<string>();
    for (let y = 0; y < grid.rows; y += 1) {
      for (let x = 0; x < grid.cols; x += 1) protectedCells.add(`${x},${y}`);
    }
    expect(
      tryPlaceWorldRuin(
        { ...context, canvas: empty, layout: empty.layout, protectedCells },
        'protected',
        'wizardTower',
      ),
    ).toBe(false);
  });

  it('uses the same modular town lots without exposing live civic services', () => {
    const footprint = getHumanTownFootprint(placement);
    const districts: Record<string, TownDistrictKind> = Object.fromEntries(
      Object.entries(footprint.districts).map(([offset, district]) => {
        const [x, y] = offset.split(',').map(Number);
        return [`${10 + x},${10 + y},0`, district];
      }),
    );
    const town = createPhysicalHumanTown({
      biomeId: palette.biomeId,
      seed: placement.seed,
      townId: placement.id,
      districtRoomIds: districts,
      entranceRoomId: getHumanTownEntranceRoomId(placement),
      exitRoomIds: getHumanTownExitRoomIds(placement),
      entranceGateSide: footprint.entranceSide,
      exitGateSides: [footprint.exitSide],
      modularGrid: grid,
    });
    let lots = 0;
    for (const [offset, district] of Object.entries(footprint.districts)) {
      const [x, y] = offset.split(',').map(Number);
      const roomId = `${10 + x},${10 + y},0`;
      const room = createTownDistrictRoom({
        town,
        roomId,
        districtKind: district,
        grid,
        ...palette,
        connections: getHumanTownConnections(placement, roomId),
      });
      const membership = { placement, roomId, role: 'inside' as const, district };
      const ruined = projectRuinedTown(room, membership, grid, [], []);
      const buildings = town.buildings.filter(
        (building) =>
          building.roomId === roomId && building.kind !== 'gatehouse' && building.templateId,
      );
      lots += buildings.length;
      expect(
        ruined.ruins?.filter((site) => site.kind === 'townBuilding').map((site) => site.id),
      ).toEqual(buildings.map((building) => building.id));
      expect(ruined.ruinedTown?.footprint).toEqual(placement.bounds);
      expect(ruined.town).toBeUndefined();
      expect(ruined.layerEntrances).toBeUndefined();
      expect(ruined.garage).toBeUndefined();
      expect(getSafeZoneRules(ruined, { x: 12, y: 12 })).toBeNull();
      expect(getSpawnPolicy(ruined).bosses).toBe('suppress');
      expect(ruined).toEqual(projectRuinedTown(room, membership, grid, [], []));
      expect(room.town).toBeDefined();
    }
    expect(lots).toBeGreaterThan(0);
  });

  it('opens identical wall breaches on both sides of a shared room edge', () => {
    let count = 0;
    for (let i = 0; i < 40; i += 1) {
      const p = { ...placement, id: 'town-' + i };
      const left = ruinedTownBreach(p.id, '10,10,0', 'east', grid);
      const right = ruinedTownBreach(p.id, '11,10,0', 'west', grid);
      expect(left).toEqual(right);
      if (!left) continue;
      count += 1;
      const a = projectRuinedTown(
        blankRoom('10,10,0', '#'),
        { placement: p, role: 'inside', roomId: '10,10,0' },
        grid,
        ['east'],
        [],
      );
      const b = projectRuinedTown(
        blankRoom('11,10,0', '#'),
        { placement: p, role: 'adjacent', roomId: '11,10,0' },
        grid,
        ['west'],
        [],
      );
      for (let y = left.start; y < left.start + left.width; y += 1) {
        expect(a.layout[y][grid.cols - 1]).toBe('.');
        expect(b.layout[y][0]).toBe('.');
      }
    }
    expect(count).toBeGreaterThan(0);
  });

  it('leaves the ruined gate traversable and renders broken masonry', () => {
    const room = projectRuinedTown(
      blankRoom('10,10,0', '#'),
      { placement, role: 'inside', roomId: '10,10,0' },
      grid,
      ['north'],
      ['north'],
    );
    expect(room.ruinedTown?.brokenGates).toEqual(['north']);
    for (let x = grid.cols / 2 - 2; x <= grid.cols / 2 + 2; x += 1) {
      expect(room.layout[0][x]).toBe('.');
    }
    expect(roomDecorationAt(room, grid.cols / 2 - 2, 1)?.variant).toBe('brokenGate');
    expect(isRuinedTownPlacement(placement, 3)).toBe(false);
  });

  it('uses the wizard combat role and does not respawn a cleared encounter', () => {
    const room = place('wizardTower', 'wizard-test');
    const enemies = new EnemyManager(grid, createRng('wizard-test'));
    expect(enemies.ensureRuinOccupants(room.id, room, [])).toBe(true);
    expect(enemies.getEnemiesInRoom(room.id)).toHaveLength(1);
    expect(enemies.getEnemiesInRoom(room.id)[0].arcaneRole).toBe('wizard');
    expect(room.ruinEncounterInitialized).toBe(true);
    room.ruinEncounterInitialized = false;
    expect(enemies.ensureRuinOccupants(room.id, room, [])).toBe(true);
    expect(enemies.getEnemiesInRoom(room.id)).toHaveLength(1);
    enemies.clearAll();
    expect(enemies.ensureRuinOccupants(room.id, room, [])).toBe(true);
    expect(enemies.getEnemiesInRoom(room.id)).toHaveLength(0);
  });
  it('clears the generated lot once, preserves reciprocal portals, and frees the soil', () => {
    const room = place('house', 'clear-test');
    const site = room.ruins![0]!;
    const point = site.cells.find(({ x, y }) => room.layout[y][x] === '#')!;
    const portal = site.cells.find(({ x, y }) => room.layout[y][x] === '.')!;
    room.portals.push({ ...portal, destRoomId: '10,10,-1', destX: portal.x, destY: portal.y });
    expect(ruinSiteAt(room, point.x, point.y)?.id).toBe(site.id);
    expect(clearRuinSite(room, site.id)).toBe(true);
    expect(room.layout[point.y][point.x]).toBe('.');
    expect(ruinSiteAt(room, point.x, point.y)).toBeUndefined();
    expect(room.portals).toHaveLength(1);
    expect(room.ruins![0]!.condition).toBe('cleared');
    expect(clearRuinSite(room, site.id)).toBe(false);
  });
  it('links three distinct floors, places neutral servants below the wizard and uses local combat coordinates', () => {
    const ground = place('wizardTower', 'three-floors');
    attachWizardTowerEntrance(ground);
    expect(ground.wizardTower?.floor).toBe(1);
    const buildFloor = (parent: RoomSnapshot) => {
      const stairs = parent.layerEntrances![0]!;
      const instance: LayerInstance = {
        id: stairs.layerId,
        kind: stairs.kind,
        parentRoomId: parent.id,
        entranceId: stairs.id,
        templateId: stairs.templateId,
        seed: 'test',
        state: 'available',
        ...wizardTowerFloorDoorTiles(grid),
        returnPosition: stairs.returnPosition,
        zones: [],
        boundaryMode: 'solidWalls',
      };
      return createWizardTowerFloor(instance, parent, grid);
    };
    const second = buildFloor(ground);
    const third = buildFloor(second);
    const enemies = new EnemyManager(grid, createRng('tower'));
    for (const room of [ground, second, third])
      expect(enemies.ensureRuinOccupants(room.id, room, [])).toBe(true);
    expect(enemies.getEnemiesInRoom(ground.id)).toHaveLength(0);
    expect(enemies.getEnemiesInRoom(second.id)).toHaveLength(0);
    expect(second.wizardTowerCaptives).toHaveLength(2);
    expect(third.wizardTower?.floor).toBe(3);
    expect(enemies.getEnemiesInRoom(third.id)[0]?.arcaneRole).toBe('wizard');
    enemies.clearAll();
    third.wizardTower = { ...third.wizardTower!, defeated: true };
    third.ruinEncounterInitialized = false;
    expect(enemies.ensureRuinOccupants(third.id, third, [])).toBe(true);
    expect(enemies.getEnemiesInRoom(third.id)).toHaveLength(0);
    expect(third.layout[third.layer!.exit.y][third.layer!.exit.x]).toBe('v');
    expect(second.layer!.parentRoomId).toBe(ground.id);
    expect(third.layer!.parentRoomId).toBe(second.id);
  });
  it('enforces demolition permission, then admits ordinary construction and farming on the cleared lot', () => {
    const room = place('house', 'reclaim-permission');
    const site = room.ruins![0]!;
    const point = site.cells.find(({ x, y }) => room.layout[y][x] === '.')!;
    const construction = new ConstructionState();
    const plan = planStructureStamp(getStructureBlueprint('farm-fence')!, point, 'north');
    construction.claimRoom(room.id, 'owner');
    expect(construction.demolishRuin(room, site.id, 'visitor')).toBe(false);
    expect(construction.validatePlacement({ room, plan, ownerId: 'owner' }).reasons).toContain(
      'protected-landmark',
    );
    expect(resolveSoilSubstrate(room, point.x, point.y)).toBeUndefined();
    expect(construction.demolishRuin(room, site.id, 'owner')).toBe(true);
    expect(construction.validatePlacement({ room, plan, ownerId: 'owner' }).valid).toBe(true);
    expect(resolveSoilSubstrate(room, point.x, point.y)).toBeDefined();
  });
});
