import type { GridConfig } from '../config/gameConfig.js';
import { createRng } from '../core/rng.js';
import { parseCoordinateRoomId } from './roomAddress.js';
import type { TownBuilding, TownStructure } from './town.js';
import type { RoomArea } from './types.js';

export type TownOutdoorKind = 'garden' | 'graveyard' | 'stalls' | 'detention';
export interface TownOutdoorFeature {
  roomId: string;
  kind: TownOutdoorKind;
  bounds: RoomArea;
}

export interface TownLandmark {
  kind: 'lake' | 'chasm' | 'park' | 'ruins';
  /** World tile coordinates; one shape is shared by every room. */
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
}

export interface ModularTownPlan {
  version: 1;
  cols: number;
  rows: number;
  landmark?: TownLandmark;
  features: TownOutdoorFeature[];
}

interface Lot {
  roomId: string;
  bounds: RoomArea;
  facesSouth: boolean;
  district: TownBuilding['district'];
}

const OPTIONAL: Partial<Record<TownBuilding['kind'], readonly [number, number, number]>> = {
  butcherShop: [0.45, 0.70, 0.90],
  potionMaker: [0.30, 0.55, 0.85],
  mapper: [0.25, 0.50, 0.75],
  wizardShop: [0.15, 0.35, 0.65],
};

function worldPoint(plan: ModularTownPlan, roomId: string, x: number, y: number) {
  const coord = parseCoordinateRoomId(roomId);
  return coord ? { x: coord.x * plan.cols + x, y: coord.y * plan.rows + y } : undefined;
}

export function townLandmarkTile(
  plan: ModularTownPlan, roomId: string, x: number, y: number,
): string | undefined {
  const landmark = plan.landmark;
  const point = worldPoint(plan, roomId, x, y);
  if (!landmark || !point) return undefined;
  // Room-centre road axes are a continuous protected grid. The landmark
  // occupies the space around the central seam, never a gate or its runup.
  if (Math.abs(x - Math.floor(plan.cols / 2)) <= 2 ||
      Math.abs(y - Math.floor(plan.rows / 2)) <= 2) return undefined;
  const dx = (point.x + 0.5 - landmark.x) / landmark.radiusX;
  const dy = (point.y + 0.5 - landmark.y) / landmark.radiusY;
  if (dx * dx + dy * dy > 1) return undefined;
  if (landmark.kind === 'lake' || landmark.kind === 'chasm') return '~';
  if (landmark.kind === 'park') return (point.x + point.y) % 5 === 0 ? 'P' : '.';
  return (point.x + point.y) % 4 === 0 ? 'M' : '.';
}

function selectLandmark(town: TownStructure, plan: ModularTownPlan): TownLandmark | undefined {
  const rng = createRng(`${town.id}:landmark:v1`);
  const roll = rng();
  if (roll >= 0.35) return undefined;
  const coords = town.physicalRoomIds.flatMap((id) => {
    const coord = parseCoordinateRoomId(id);
    return coord ? [coord] : [];
  });
  if (coords.length < 4) return undefined;
  const xs = coords.map((point) => point.x);
  const ys = coords.map((point) => point.y);
  const middleX = (Math.min(...xs) + Math.max(...xs) + 1) / 2;
  const middleY = (Math.min(...ys) + Math.max(...ys) + 1) / 2;
  const seamX = Math.round(middleX);
  const seamY = Math.round(middleY);
  // A cross has no four-room corner. Reserve a compact feature in a
  // quadrant of its central room, rather than spill into wilderness.
  const occupied = new Set(coords.map((point) => `${point.x},${point.y}`));
  const fullCorner = [-1, 0].every((dx) => [-1, 0].every((dy) =>
    occupied.has(`${seamX + dx},${seamY + dy}`),
  ));
  const kind = roll < 0.10 ? (rng() < 0.5 ? 'lake' : 'chasm') : rng() < 0.5 ? 'park' : 'ruins';
  if (!fullCorner) {
    // Keep uncommon major geography on footprints that can support it.
    if (kind === 'lake' || kind === 'chasm') return undefined;
    return {
      kind, x: Math.floor(middleX) * plan.cols + 7, y: Math.floor(middleY) * plan.rows + 6,
      radiusX: 4, radiusY: 3,
    };
  }
  return { kind, x: seamX * plan.cols, y: seamY * plan.rows,
    radiusX: kind === 'chasm' ? 6 : 9, radiusY: kind === 'chasm' ? 10 : 8 };
}

function intersectsLandmark(plan: ModularTownPlan, roomId: string, bounds: RoomArea): boolean {
  for (let y = bounds.top - 1; y <= bounds.top + bounds.height; y += 1) {
    for (let x = bounds.left - 1; x <= bounds.left + bounds.width; x += 1) {
      if (townLandmarkTile(plan, roomId, x, y) !== undefined) return true;
    }
  }
  return false;
}

/** Reuse existing gameplay building templates; placement owns only geometry and selection. */
export function planModularTown(town: TownStructure, grid: GridConfig): {
  plan: ModularTownPlan; buildings: TownBuilding[];
} {
  const plan: ModularTownPlan = { version: 1, cols: grid.cols, rows: grid.rows, features: [] };
  plan.landmark = selectLandmark(town, plan);
  const rng = createRng(`${town.id}:lots:v1`);
  const tier = town.physicalRoomIds.length >= 8 ? 2 : town.physicalRoomIds.length >= 5 ? 1 : 0;
  const lots: Lot[] = [];
  const cx = Math.floor(grid.cols / 2);
  const cy = Math.floor(grid.rows / 2);
  // Leave the centre axes and five-deep seam runups clear. Every door
  // faces a three-or-more-tile public aisle; no independent room RNG.
  for (const roomId of town.physicalRoomIds) {
    const district = town.districtByRoomId[roomId] ?? 'square';
    for (const facesSouth of [true, false]) {
      for (const left of [3, cx + 4]) {
        const top = facesSouth ? 3 : cy + 4;
        const width = left === 3 ? cx - 6 : grid.cols - left - 3;
        const height = facesSouth ? cy - 6 : grid.rows - top - 3;
        const bounds = { left, top, width, height };
        if (width >= 6 && height >= 4 && !intersectsLandmark(plan, roomId, bounds)) {
          lots.push({ roomId, bounds, facesSouth, district });
        }
      }
    }
  }
  // Deterministic shuffle before stable compatibility ranking.
  for (let i = lots.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [lots[i], lots[j]] = [lots[j]!, lots[i]!];
  }
  const buildings: TownBuilding[] = [];
  const available = town.buildings.filter((building) => building.kind !== 'gatehouse' && building.kind !== 'guildAccess');
  const homes = available.filter((building) => building.kind === 'residentialHome');
  const required = ['tavern', 'townHall', 'generalStore'] as const;
  const takeLot = (building: TownBuilding): boolean => {
    const minWidth = building.kind === 'tavern' ? 10 : building.kind === 'residentialHome' ? 6 : 7;
    const minHeight = building.kind === 'tavern' ? 5 : 4;
    const eligible = lots.filter((lot) => lot.bounds.width >= minWidth && lot.bounds.height >= minHeight);
    eligible.sort((a, b) => Number(b.district === building.district) - Number(a.district === building.district));
    const lot = eligible[0];
    if (!lot) return false;
    lots.splice(lots.indexOf(lot), 1);
    const width = Math.min(lot.bounds.width, building.kind === 'tavern' ? 11 : building.bounds.width);
    const height = Math.min(lot.bounds.height, building.bounds.height);
    const left = lot.bounds.left + Math.floor((lot.bounds.width - width) / 2);
    const top = lot.facesSouth ? lot.bounds.top + lot.bounds.height - height : lot.bounds.top;
    const bounds = { left, top, width, height };
    buildings.push({
      ...building, district: lot.district, roomId: lot.roomId, bounds,
      door: { x: left + Math.floor(width / 2), y: lot.facesSouth ? top + height - 1 : top },
    });
    return true;
  };
  for (const kind of required) {
    const building = available.find((entry) => entry.kind === kind);
    if (!building || !takeLot(building)) throw new Error(`No required ${kind} lot in ${town.id}`);
  }
  for (const home of homes.slice(0, 2)) {
    if (!takeLot(home)) throw new Error(`No required home lot in ${town.id}`);
  }
  // Detention is a reserved civic holding area, not a new arrest system.
  const placeFeature = (kind: TownOutdoorKind, preferred: TownBuilding['district']) => {
    const candidates = [...lots].sort((a, b) => Number(b.district === preferred) - Number(a.district === preferred));
    const lot = candidates[0];
    if (!lot) return false;
    lots.splice(lots.indexOf(lot), 1);
    plan.features.push({ kind, roomId: lot.roomId, bounds: { ...lot.bounds } });
    return true;
  };
  placeFeature('detention', 'townCenter');
  const inventoryRng = createRng(`${town.id}:inventory:v1`);
  for (const building of available) {
    const weights = OPTIONAL[building.kind];
    if (weights && inventoryRng() < weights[tier]) takeLot(building);
  }
  const extraHomeCount = tier === 0 ? 1 : tier === 1 ? 2 : 4;
  for (let i = 0; i < extraHomeCount; i += 1) {
    const template = homes[i + 2] ?? homes[0];
    if (!template) break;
    const owner = town.residents.filter((resident) => resident.role === 'resident')[i + 2];
    takeLot({
      ...template, id: homes[i + 2]?.id ?? `${town.id}:building:home-extra-${i}`,
      displayName: `Locked Residence ${i + 3}`, interiorTitle: `Town Home ${i + 3}`,
      ownerResidentId: owner?.id, ownerResidentRole: 'resident',
    });
  }
  for (const [kind, chances, district] of [
    ['stalls', [0.55, 0.80, 0.95], 'marketStreet'],
    ['garden', [0.40, 0.60, 0.85], 'residentialStreet'],
    ['graveyard', [0.25, 0.45, 0.65], 'residentialStreet'],
  ] as const) {
    if (inventoryRng() < chances[tier]) placeFeature(kind, district);
  }
  const guild = town.buildings.find((building) => building.kind === 'guildAccess');
  if (guild) {
    const home = buildings.find((building) => building.kind === 'residentialHome');
    if (!home) throw new Error(`No residential guild site in ${town.id}`);
    // The reserved outer gap next to a residential building is not a lot.
    const roomId = home.roomId;
    const x = home.bounds.left - 1;
    const y = home.bounds.top + Math.floor(home.bounds.height / 2);
    buildings.push({ ...guild, roomId, district: home.district, door: { x, y },
      bounds: { left: x, top: y, width: 1, height: 1 } });
  }
  return { plan, buildings };
}
