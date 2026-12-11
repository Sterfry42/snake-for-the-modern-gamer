import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { createPhysicalHumanTown, createTownDistrictRoom } from '../town.js';
import type { TownDistrictKind } from '../town.js';
import { getHumanTownFootprint, modularTownLayoutForSeed } from '../generation/townStructureResolver.js';
import { unreachableTargets } from '../../test/headless/townAtlas.js';

const grid = defaultGameConfig.grid;

describe('modular settlement planning', () => {
  it('selects all supported size classes and never linear footprints', () => {
    const counts = new Set<number>();
    for (let seed = 0; seed < 200; seed += 1) {
      const footprint = getHumanTownFootprint({
        id: 'test', kind: 'humanTown', anchor: { x: 0, y: 0, z: 0 }, seed,
        layoutId: modularTownLayoutForSeed(seed), bounds: { left: 0, top: 0, width: 6, height: 6, z: 0 },
      });
      counts.add(Object.keys(footprint.districts).length);
      expect(Object.values(footprint.districts)).not.toContain('backAlley');
    }
    expect([...counts].sort()).toEqual([4, 5, 6, 8, 9]);
  });

  it('plans real lots, services, guilds, landmarks and reachable entrances deterministically', () => {
    const kinds = new Set<string>();
    const landmarks = new Set<string>();
    for (let seed = 0; seed < 100; seed += 1) {
      const footprint = getHumanTownFootprint({
        id: 'test', kind: 'humanTown', anchor: { x: 0, y: 0, z: 0 }, seed,
        layoutId: modularTownLayoutForSeed(seed), bounds: { left: 0, top: 0, width: 6, height: 6, z: 0 },
      });
      const districts: Record<string, TownDistrictKind> = Object.fromEntries(
        Object.entries(footprint.districts).map(([id, district]) => [id + ',0', district]),
      );
      const ids = Object.keys(districts);
      const args = {
        biomeId: 'verdigris-basin' as const, seed, townId: 'modular-' + seed,
        districtRoomIds: districts, entranceRoomId: ids[0]!, exitRoomIds: [ids[ids.length - 1]!],
        modularGrid: grid,
      };
      const town = createPhysicalHumanTown(args);
      expect(createPhysicalHumanTown(args)).toEqual(town);
      const inventory = town.buildings.map((building) => building.kind);
      for (const kind of ['townHall', 'generalStore', 'tavern', 'guildAccess']) expect(inventory).toContain(kind);
      expect(inventory.filter((kind) => kind === 'residentialHome').length).toBeGreaterThanOrEqual(2);
      expect(town.residents.some((resident) => resident.role === 'beggar')).toBe(true);
      const gateGuardIds = new Set(town.gates.flatMap((gate) => [gate.insideGuardResidentId, gate.outsideGuardResidentId]));
      expect(town.residents.filter((resident) => !gateGuardIds.has(resident.id) && resident.role !== 'beggar')
        .every((resident) => resident.homeRoomId?.startsWith('layer:townInterior:'))).toBe(true);
      if (ids.length === 9) {
        expect(town.modularPlan?.courtyardRoomId).toBeTruthy();
        expect(town.buildings.some((building) => building.roomId === town.modularPlan?.courtyardRoomId)).toBe(false);
      }
      expect(town.guildJobs.every((job) => ids.includes(job.targetRoomId))).toBe(true);
      expect(town.modularPlan?.features.some((feature) => feature.kind === 'detention')).toBe(true);
      expect(town.modularPlan?.board?.roomId).toBe(town.buildings.find((building) => building.kind === 'townHall')?.roomId);
      for (const [kind, role] of [['mapper', 'mapper'], ['wizardShop', 'wizard'], ['potionMaker', 'potionMaker'], ['butcherShop', 'butcher']] as const) {
        expect(town.residents.some((resident) => resident.role === role)).toBe(inventory.includes(kind));
      }
      kinds.add(inventory.filter((kind) => ['mapper', 'wizardShop', 'potionMaker', 'butcherShop'].includes(kind)).sort().join(','));
      if (town.modularPlan?.landmark) landmarks.add(town.modularPlan.landmark.kind);
      for (const id of ids) {
        const [x, y] = id.split(',').map(Number);
        const connections = Object.fromEntries(
          ([['north', x, y - 1], ['south', x, y + 1], ['east', x + 1, y], ['west', x - 1, y]] as const)
            .map(([side, dx, dy]) => [side, `${dx},${dy},0`])
            .filter(([, neighbor]) => districts[neighbor!]),
        );
        const room = createTownDistrictRoom({
          town, roomId: id, districtKind: districts[id]!, grid,
          biomeId: args.biomeId, biomeTitle: 'Basin', backgroundColor: 0, wallColor: 0, wallOutlineColor: 0,
          connections,
        });
        expect(room.layerEntrances?.length ?? 0).toBe(town.buildings.filter((building) => building.roomId === id && building.templateId).length);
        const board = town.modularPlan?.board;
        if (board?.roomId === id) expect(room.layout[board.y]?.[board.x]).toBe('D');
        const garage = town.modularPlan?.features.find((feature) => feature.kind === 'garage' && feature.roomId === id);
        if (garage) expect(room.garage?.bounds).toEqual(garage.bounds);
        expect(unreachableTargets(room, (room.layerEntrances ?? []).map((entry) => ({
          ...entry.returnPosition, label: entry.label,
        })))).toEqual([]);
      }
    }
    expect(kinds.size).toBeGreaterThan(3);
    expect(landmarks.size).toBeGreaterThan(1);
  });
});
