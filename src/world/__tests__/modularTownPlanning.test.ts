import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import {
  createPhysicalHumanTown,
  createTownDistrictRoom,
  townBuildingForLayer,
  townBuildingLayerId,
  townPublicPointsOfInterest,
} from '../town.js';
import type { TownDistrictKind } from '../town.js';
import {
  getHumanTownConnections,
  getHumanTownEntranceRoomId,
  getHumanTownExitRoomIds,
  getHumanTownFootprint,
  modularTownLayoutForSeed,
} from '../generation/townStructureResolver.js';
import { unreachableTargets } from '../../test/headless/townAtlas.js';
import { FarmingState } from '../../farming/farmingState.js';
import { isTownGardenPlot } from '../townPlanning.js';
import { resolveSoilSubstrate } from '../../farming/soilResolver.js';
import type { MultiRoomStructurePlacement } from '../generation/multiRoomStructures.js';

const grid = defaultGameConfig.grid;

describe('modular settlement planning', () => {
  it('selects all supported size classes and never linear footprints', () => {
    const counts = new Set<number>();
    for (let seed = 0; seed < 200; seed += 1) {
      const footprint = getHumanTownFootprint({
        id: 'test',
        kind: 'humanTown',
        anchor: { x: 0, y: 0, z: 0 },
        seed,
        layoutId: modularTownLayoutForSeed(seed),
        bounds: { left: 0, top: 0, width: 6, height: 6, z: 0 },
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
      const placement: MultiRoomStructurePlacement = {
        id: 'test',
        kind: 'humanTown',
        anchor: { x: 0, y: 0, z: 0 },
        seed,
        layoutId: modularTownLayoutForSeed(seed),
        bounds: { left: 0, top: 0, width: 6, height: 6, z: 0 },
      };
      const footprint = getHumanTownFootprint(placement);
      const districts: Record<string, TownDistrictKind> = Object.fromEntries(
        Object.entries(footprint.districts).map(([id, district]) => [id + ',0', district]),
      );
      const ids = Object.keys(districts);
      const args = {
        biomeId: 'verdigris-basin' as const,
        seed,
        townId: 'modular-' + seed,
        districtRoomIds: districts,
        entranceRoomId: getHumanTownEntranceRoomId(placement),
        exitRoomIds: getHumanTownExitRoomIds(placement),
        entranceGateSide: footprint.entranceSide,
        exitGateSides: [footprint.exitSide],
        modularGrid: grid,
      };
      const town = createPhysicalHumanTown(args);
      expect(createPhysicalHumanTown(args)).toEqual(town);
      const inventory = town.buildings.map((building) => building.kind);
      for (const kind of ['townHall', 'generalStore', 'tavern', 'guildAccess'])
        expect(inventory).toContain(kind);
      expect(inventory.filter((kind) => kind === 'residentialHome').length).toBeGreaterThanOrEqual(
        2,
      );
      expect(town.residents.some((resident) => resident.role === 'beggar')).toBe(true);
      const gateGuardIds = new Set(
        town.gates.flatMap((gate) => [gate.insideGuardResidentId, gate.outsideGuardResidentId]),
      );
      expect(
        town.residents
          .filter((resident) => !gateGuardIds.has(resident.id) && resident.role !== 'beggar')
          .every((resident) => resident.homeRoomId?.startsWith('layer:townInterior:')),
      ).toBe(true);
      if (ids.length === 9) {
        expect(town.modularPlan?.courtyardRoomId).toBeTruthy();
        expect(
          town.buildings.some((building) => building.roomId === town.modularPlan?.courtyardRoomId),
        ).toBe(false);
      }
      expect(town.guildJobs.every((job) => ids.includes(job.targetRoomId))).toBe(true);
      for (const resident of town.residents) {
        if (!resident.homeRoomId?.startsWith('layer:')) continue;
        const home = townBuildingForLayer(town, resident.homeRoomId);
        expect(home?.kind === 'residentialHome' || home?.kind === 'tavern').toBe(true);
        expect(ids).toContain(home?.roomId);
      }
      const jail = town.buildings.find((building) => building.kind === 'jail');
      expect(jail).toMatchObject({ templateId: 'jail', enterable: true, publicAccess: true });
      expect(jail && townBuildingLayerId(jail)).toBeTruthy();
      expect(town.modularPlan?.features.some((feature) => feature.kind === 'detention')).toBe(
        false,
      );
      expect(
        town.residents.filter((resident) => resident.id.includes(':resident:stall:')).length,
      ).toBe(town.modularPlan?.features.filter((feature) => feature.kind === 'stalls').length);
      expect(town.modularPlan?.board?.roomId).toBe(
        town.buildings.find((building) => building.kind === 'townHall')?.roomId,
      );
      for (const [kind, role] of [
        ['mapper', 'mapper'],
        ['wizardShop', 'wizard'],
        ['gym', 'physicalTrainer'],
        ['potionMaker', 'potionMaker'],
        ['butcherShop', 'butcher'],
        ['weaponShop', 'gunsmith'],
        ['barberShop', 'barber'],
        ['gardenCenter', 'gardener'],
      ] as const) {
        expect(town.residents.some((resident) => resident.role === role)).toBe(
          inventory.includes(kind),
        );
      }
      kinds.add(
        inventory
          .filter((kind) => ['mapper', 'wizardShop', 'potionMaker', 'butcherShop'].includes(kind))
          .sort()
          .join(','),
      );
      if (town.modularPlan?.landmark) landmarks.add(town.modularPlan.landmark.kind);
      for (const id of ids) {
        const connections = getHumanTownConnections(placement, id);
        const room = createTownDistrictRoom({
          town,
          roomId: id,
          districtKind: districts[id]!,
          grid,
          biomeId: args.biomeId,
          biomeTitle: 'Basin',
          backgroundColor: 0,
          wallColor: 0,
          wallOutlineColor: 0,
          connections,
        });
        expect(room.layerEntrances?.length ?? 0).toBe(
          town.buildings.filter((building) => building.roomId === id && building.templateId).length,
        );
        for (const entry of room.layerEntrances ?? []) {
          const building = townBuildingForLayer(town, entry.layerId);
          expect(building?.roomId).toBe(id);
          expect(building && townBuildingLayerId(building)).toBe(entry.layerId);
        }
        expect(townPublicPointsOfInterest(room)).not.toContain('Thieves Guild');
        const board = town.modularPlan?.board;
        if (board?.roomId === id) expect(room.layout[board.y]?.[board.x]).toBe('D');
        const garage = town.modularPlan?.features.find(
          (feature) => feature.kind === 'garage' && feature.roomId === id,
        );
        if (garage) expect(room.garage?.bounds).toEqual(garage.bounds);
        if (
          town.modularPlan?.features.some(
            (feature) => feature.roomId === id && feature.kind === 'garden',
          )
        ) {
          const farms = new FarmingState();
          farms.tendTownGarden(room, 'spring');
          expect(farms.cells(id).length).toBeGreaterThan(0);
          for (const cell of farms.cells(id)) {
            expect(isTownGardenPlot(room, cell.x, cell.y)).toBe(true);
            expect(resolveSoilSubstrate(room, cell.x, cell.y)).toBeTruthy();
            expect(farms.municipal(id, cell.x, cell.y)?.harvest).toBe(true);
          }
          const before = farms.save();
          farms.tendTownGarden(room, 'spring');
          expect(farms.save()).toEqual(before);
        }
        expect(
          unreachableTargets(
            room,
            (room.layerEntrances ?? []).map((entry) => ({
              ...entry.returnPosition,
              label: entry.label ?? entry.layerId,
            })),
          ),
        ).toEqual([]);
      }
    }
    expect(kinds.size).toBeGreaterThan(3);
    expect(landmarks.size).toBeGreaterThan(1);
  });
});
