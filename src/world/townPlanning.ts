import type { GridConfig } from '../config/gameConfig.js';
import { createRng } from '../core/rng.js';
import { parseCoordinateRoomId } from './roomAddress.js';
import type { TownBuilding, TownStructure } from './town.js';
import type { RoomArea } from './types.js';

export type TownOutdoorKind =
  | 'garden'
  | 'graveyard'
  | 'stalls'
  | 'detention'
  | 'garage'
  | 'park'
  | 'ruins'
  | 'construction'
  | 'vacant';
export interface TownOutdoorFeature {
  roomId: string;
  kind: TownOutdoorKind;
  bounds: RoomArea;
  facesSouth: boolean;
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
  center: { x: number; y: number };
  courtyardRoomId?: string;
  board?: { roomId: string; x: number; y: number };
  features: TownOutdoorFeature[];
}

interface Lot {
  roomId: string;
  bounds: RoomArea;
  facesSouth: boolean;
  district: TownBuilding['district'];
}

const OPTIONAL: Partial<Record<TownBuilding['kind'], readonly [number, number, number]>> = {
  butcherShop: [0.45, 0.7, 0.9],
  potionMaker: [0.3, 0.55, 0.85],
  mapper: [0.25, 0.5, 0.75],
  wizardShop: [0.15, 0.35, 0.65],
};

function worldPoint(plan: ModularTownPlan, roomId: string, x: number, y: number) {
  const coord = parseCoordinateRoomId(roomId);
  return coord ? { x: coord.x * plan.cols + x, y: coord.y * plan.rows + y } : undefined;
}

export function townLandmarkTile(
  plan: ModularTownPlan,
  roomId: string,
  x: number,
  y: number,
): string | undefined {
  const landmark = plan.landmark;
  const point = worldPoint(plan, roomId, x, y);
  if (!landmark || !point) return undefined;
  // Room-centre road axes are a continuous protected grid. The landmark
  // occupies the space around the central seam, never a gate or its runup.
  if (Math.abs(x - Math.floor(plan.cols / 2)) <= 2 || Math.abs(y - Math.floor(plan.rows / 2)) <= 2)
    return undefined;
  const dx = (point.x + 0.5 - landmark.x) / landmark.radiusX;
  const dy = (point.y + 0.5 - landmark.y) / landmark.radiusY;
  if (dx * dx + dy * dy > 1) return undefined;
  if (landmark.kind === 'lake' || landmark.kind === 'chasm') return '~';
  if (landmark.kind === 'park') return (point.x + point.y) % 5 === 0 ? 'P' : '.';
  return (point.x + point.y) % 4 === 0 ? 'M' : '.';
}

/** A central pedestrian plaza or shoreline, shared across room boundaries. */
export function townPlazaTile(
  plan: ModularTownPlan,
  roomId: string,
  x: number,
  y: number,
): boolean {
  const point = worldPoint(plan, roomId, x, y);
  if (!point) return false;
  const center = plan.landmark ?? plan.center;
  if (!center) return false;
  const rx = plan.landmark ? plan.landmark.radiusX + 2 : 3;
  const ry = plan.landmark ? plan.landmark.radiusY + 2 : 3;
  const dx = (point.x + 0.5 - center.x) / rx;
  const dy = (point.y + 0.5 - center.y) / ry;
  return dx * dx + dy * dy <= 1;
}

function townCenter(town: TownStructure, grid: GridConfig): { x: number; y: number } {
  const coords = town.physicalRoomIds.flatMap((id) => {
    const coord = parseCoordinateRoomId(id);
    return coord ? [coord] : [];
  });
  if (!coords.length) throw new Error(`No physical rooms for ${town.id}`);
  const xs = coords.map((point) => point.x);
  const ys = coords.map((point) => point.y);
  return {
    x: ((Math.min(...xs) + Math.max(...xs) + 1) * grid.cols) / 2,
    y: ((Math.min(...ys) + Math.max(...ys) + 1) * grid.rows) / 2,
  };
}

function selectLandmark(town: TownStructure, plan: ModularTownPlan): TownLandmark | undefined {
  const rng = createRng(`${town.id}:landmark:v1`);
  const roll = rng();
  if (plan.courtyardRoomId) {
    return { kind: roll < 0.5 ? 'park' : 'ruins', ...plan.center, radiusX: 11, radiusY: 8 };
  }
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
  const fullCorner = [-1, 0].every((dx) =>
    [-1, 0].every((dy) => occupied.has(`${seamX + dx},${seamY + dy}`)),
  );
  const dry = [
    'ember-waste',
    'ember-caverns',
    'glass-desert',
    'amber-dunes',
    'ash-steppe',
  ].includes(town.biomeId);
  const kind =
    roll < 0.1 ? (dry || rng() < 0.5 ? 'chasm' : 'lake') : rng() < 0.5 ? 'park' : 'ruins';
  if (!fullCorner) {
    // Keep uncommon major geography on footprints that can support it.
    if (kind === 'lake' || kind === 'chasm') return undefined;
    return {
      kind,
      x: Math.floor(middleX) * plan.cols + 7,
      y: Math.floor(middleY) * plan.rows + 6,
      radiusX: 4,
      radiusY: 3,
    };
  }
  return {
    kind,
    x: seamX * plan.cols,
    y: seamY * plan.rows,
    radiusX: kind === 'chasm' ? 6 : 9,
    radiusY: kind === 'chasm' ? 10 : 8,
  };
}

function intersectsLandmark(plan: ModularTownPlan, roomId: string, bounds: RoomArea): boolean {
  for (let y = bounds.top - 1; y <= bounds.top + bounds.height; y += 1) {
    for (let x = bounds.left - 1; x <= bounds.left + bounds.width; x += 1) {
      if (
        townLandmarkTile(plan, roomId, x, y) !== undefined ||
        (plan.landmark && townPlazaTile(plan, roomId, x, y))
      )
        return true;
    }
  }
  return false;
}

/** The authored municipal allotment is ordinary soil; its paths and other lots are not. */
export function isTownGardenPlot(
  room: Pick<import('./types.js').RoomSnapshot, 'id' | 'town' | 'layout' | 'layer'>,
  x: number,
  y: number,
): boolean {
  if (room.layer || room.layout[y]?.[x] !== '.') return false;
  return Boolean(
    room.town?.modularPlan?.features.some(
      ({ kind, roomId, bounds }) =>
        kind === 'garden' &&
        roomId === room.id &&
        x > bounds.left &&
        x < bounds.left + bounds.width - 1 &&
        y > bounds.top &&
        y < bounds.top + bounds.height - 1 &&
        (y - bounds.top) % 2 === 1,
    ),
  );
}

/** Reuse existing gameplay building templates; placement owns only geometry and selection. */
export function planModularTown(
  town: TownStructure,
  grid: GridConfig,
): {
  plan: ModularTownPlan;
  buildings: TownBuilding[];
} {
  const plan: ModularTownPlan = {
    version: 1,
    cols: grid.cols,
    rows: grid.rows,
    center: townCenter(town, grid),
    features: [],
  };
  if (town.physicalRoomIds.length === 9) {
    const id = `${Math.floor(plan.center.x / grid.cols)},${Math.floor(plan.center.y / grid.rows)},${parseCoordinateRoomId(town.physicalRoomIds[0]!)?.z ?? 0}`;
    if (town.physicalRoomIds.includes(id)) plan.courtyardRoomId = id;
  }
  plan.landmark = selectLandmark(town, plan);
  const rng = createRng(`${town.id}:lots:v1`);
  const tier = town.physicalRoomIds.length >= 8 ? 2 : town.physicalRoomIds.length >= 5 ? 1 : 0;
  const lots: Lot[] = [];
  const cx = Math.floor(grid.cols / 2);
  const cy = Math.floor(grid.rows / 2);
  // Leave the centre axes and five-deep seam runups clear. Every door
  // faces a three-or-more-tile public aisle; no independent room RNG.
  for (const roomId of town.physicalRoomIds) {
    if (roomId === plan.courtyardRoomId) continue;
    const district = town.districtByRoomId[roomId] ?? 'square';
    for (const facesSouth of [true, false]) {
      for (const left of [2, cx + 3]) {
        const top = facesSouth ? 2 : cy + 3;
        const width = left === 2 ? cx - 4 : grid.cols - left - 2;
        const height = facesSouth ? cy - 4 : grid.rows - top - 2;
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
  const available = town.buildings.filter(
    (building) => building.kind !== 'gatehouse' && building.kind !== 'guildAccess',
  );
  const homes = available.filter((building) => building.kind === 'residentialHome');
  const required = ['tavern', 'townHall', 'generalStore'] as const;
  const takeLot = (building: TownBuilding): boolean => {
    const minWidth = building.kind === 'tavern' ? 10 : building.kind === 'residentialHome' ? 6 : 7;
    const minHeight = building.kind === 'tavern' ? 7 : 4;
    const eligible = lots.filter(
      (lot) => lot.bounds.width >= minWidth && lot.bounds.height >= minHeight,
    );
    eligible.sort(
      (a, b) => Number(b.district === building.district) - Number(a.district === building.district),
    );
    const lot = eligible[0];
    if (!lot) return false;
    lots.splice(lots.indexOf(lot), 1);
    const width = Math.min(
      lot.bounds.width,
      building.kind === 'tavern' ? 11 : building.bounds.width,
    );
    const height = Math.min(lot.bounds.height, building.bounds.height);
    const left = lot.bounds.left + Math.floor((lot.bounds.width - width) / 2);
    const top = lot.facesSouth ? lot.bounds.top + lot.bounds.height - height : lot.bounds.top;
    const bounds = { left, top, width, height };
    buildings.push({
      ...building,
      district: lot.district,
      roomId: lot.roomId,
      bounds,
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
  const hall = buildings.find((building) => building.kind === 'townHall');
  if (hall) plan.board = { roomId: hall.roomId, x: cx + 3, y: cy - 2 };

  // The jail is a civic interior; arrests remain a separate future mechanic.
  const placeFeature = (kind: TownOutdoorKind, preferred: TownBuilding['district']) => {
    const candidates = lots
      .filter(
        (lot) =>
          kind !== 'garage' || (lot.facesSouth && lot.bounds.width >= 12 && lot.bounds.height >= 8),
      )
      .sort((a, b) => Number(b.district === preferred) - Number(a.district === preferred));
    const lot = candidates[0];
    if (!lot) return false;
    lots.splice(lots.indexOf(lot), 1);
    const bounds =
      kind === 'garage'
        ? { left: lot.bounds.left, top: lot.bounds.top, width: 12, height: 8 }
        : { ...lot.bounds };
    plan.features.push({ kind, roomId: lot.roomId, bounds, facesSouth: lot.facesSouth });
    return true;
  };
  const jail: TownBuilding = {
    id: `${town.id}:building:jail`,
    townId: town.id,
    district: 'townCenter',
    roomId: town.entranceRoomId,
    kind: 'jail',
    displayName: `${town.name} Jail`,
    shortLabel: 'Jail',
    interiorTitle: `${town.name} Jail`,
    doorLabel: 'Enter Jail',
    doorKind: 'civicDoor',
    door: { x: 0, y: 0 },
    bounds: { left: 0, top: 0, width: 9, height: 7 },
    templateId: 'jail',
    enterable: true,
    publicAccess: true,
  };
  if (!takeLot(jail)) throw new Error(`No jail lot in ${town.id}`);
  if (createRng(town.id + ':dlcStore:v1')() < 0.15)
    takeLot({
      ...jail,
      id: town.id + ':building:dlcStore',
      kind: 'dlcStore',
      templateId: 'dlcStore',
      district: 'marketStreet',
      displayName: 'Snake for the Modern Gamer DLC Store',
      shortLabel: 'DLC Store',
      interiorTitle: 'Official Snake DLC Store',
      doorLabel: 'Enter DLC Store',
    });
  const inventoryRng = createRng(`${town.id}:inventory:v1`);
  const garageChance = [0.2, 0.45, 0.75][tier]!;
  if (createRng(`${town.id}:garage:v1`)() < garageChance) placeFeature('garage', 'marketStreet');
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
      ...template,
      id: homes[i + 2]?.id ?? `${town.id}:building:home-extra-${i}`,
      displayName: `Locked Residence ${i + 3}`,
      interiorTitle: `Town Home ${i + 3}`,
      ownerResidentId: owner?.id,
      ownerResidentRole: 'resident',
    });
  }
  for (const [kind, chances, district] of [
    ['stalls', [0.55, 0.8, 0.95], 'marketStreet'],
    ['garden', [0.4, 0.6, 0.85], 'residentialStreet'],
    ['graveyard', [0.25, 0.45, 0.65], 'residentialStreet'],
  ] as const) {
    if (inventoryRng() < chances[tier]) placeFeature(kind, district);
  }
  if (createRng(town.id + ':bank:v1')() < [0.18, 0.42, 0.7][tier]!)
    takeLot({
      ...jail,
      id: town.id + ':building:bank',
      district: 'marketStreet',
      kind: 'bank',
      templateId: 'bank',
      displayName: 'First National Snake',
      shortLabel: 'Bank',
      interiorTitle: 'First National Snake',
      doorLabel: 'Enter Bank',
    });
  // Reserve both parcels before committing either. Do not evict an existing household.
  if (
    lots.filter((l) => l.bounds.width >= 7 && l.bounds.height >= 4).length >= 2 &&
    createRng(town.id + ':realty:1')() < [0.24, 0.48, 0.72][tier]!
  ) {
    takeLot({
      ...jail,
      id: town.id + ':building:acorn',
      kind: 'homestead',
      templateId: 'homestead',
      district: 'residentialStreet',
      displayName: 'For sale · 14 Acorn Lane',
      shortLabel: '14 Acorn',
      interiorTitle: '14 Acorn Lane',
      doorLabel: '14 Acorn Lane',
      doorKind: 'homeDoorClosed',
      publicAccess: false,
    });
    takeLot({
      ...jail,
      id: town.id + ':building:realty',
      kind: 'realty',
      templateId: 'realty',
      district: 'marketStreet',
      displayName: 'Rummage & Co. Realty',
      shortLabel: 'Realty',
      interiorTitle: 'Rummage & Co. Realty',
      doorLabel: 'Enter Rummage & Co.',
    });
  }
  const coach = town.residents.find((r) => r.role === 'physicalTrainer');
  const gymRoll = createRng(town.id + ':gym:v1');
  if (coach && gymRoll() < 0.6) {
    const name = [
      'The Rep Tile',
      'No Legs, No Excuses',
      'Planet Hissness',
      'The Swole Serpent',
      'Core Strength',
      'Anytime Slitherness',
    ][Math.floor(gymRoll() * 6)]!;
    takeLot({
      ...jail,
      id: town.id + ':building:gym',
      district: 'marketStreet',
      kind: 'gym',
      templateId: 'gym',
      displayName: name,
      shortLabel: 'Gym',
      interiorTitle: name,
      doorLabel: 'Enter ' + name,
      doorKind: 'shopDoorClosed',
      ownerResidentId: coach.id,
      ownerResidentRole: coach.role,
    });
  }
  // Independent draws keep the existing service rolls stable.
  for (const [kind, chances, name] of [
    ['disco', [0.1, 0.35, 0.65], 'Saturday Night Slither'],
    ['abandonedArcade', [0.15, 0.22, 0.3], 'Abandoned Arcade'],
  ] as const) {
    if (createRng(town.id + ':' + kind + ':v1')() >= chances[tier]!) continue;
    const club = kind === 'disco';
    takeLot({
      ...jail,
      kind,
      templateId: kind,
      id: town.id + ':building:' + kind,
      district: 'marketStreet',
      displayName: name,
      shortLabel: club ? 'Disco' : 'Arcade',
      interiorTitle: name,
      doorLabel: club ? 'Enter Disco' : 'Enter Abandoned Arcade',
      doorKind: club ? 'civicDoor' : 'shopDoorClosed',
      publicAccess: club,
      crimeTarget: !club,
    });
  }
  // Independent rolls preserve existing landmarks. Rank successes before claiming scarce lots.
  const store = available.find((b) => b.kind === 'generalStore');
  const shops = (
    [
      ['weaponShop', 'gunsmith', 'Weapons Store', 'marketStreet', [0.35, 0.6, 0.85]],
      ['gardenCenter', 'gardener', 'Garden Center', 'residentialStreet', [0.35, 0.65, 0.85]],
      ['barberShop', 'barber', 'Barbershop', 'marketStreet', [0.3, 0.55, 0.8]],
    ] as const
  )
    .map(([kind, role, label, district, chance]) => {
      const draw = createRng(town.id + ':' + kind + ':v1');
      return { kind, role, label, district, eligible: draw() < chance[tier]!, priority: draw() };
    })
    .sort((a, b) => a.priority - b.priority);
  if (store)
    for (const { kind, role, label, district, eligible } of shops) {
      if (!eligible) continue;
      const owner = town.residents.find((a) => a.role === role);
      if (owner)
        takeLot({
          ...store,
          id: town.id + ':building:' + kind,
          kind,
          templateId: kind,
          district,
          displayName: town.name + ' ' + label,
          shortLabel: label,
          interiorTitle: label,
          doorLabel: 'Enter ' + label,
          ownerResidentRole: role,
          ownerResidentId: owner.id,
        });
    }
  // Account for every buildable lot without forcing identical shops in every town.
  // A deliberately vacant parcel still receives visible ground treatment.
  const infillRng = createRng(`${town.id}:infill:v1`);
  const extraHomeTemplate = homes[0];
  let infillHome = 0;
  while (lots.length > 0) {
    const lot = lots[0]!;
    const roll = infillRng();
    if (extraHomeTemplate && lot.district === 'residentialStreet' && roll < 0.35) {
      const id = `${town.id}:building:home-infill-${infillHome++}`;
      if (
        takeLot({
          ...extraHomeTemplate,
          id,
          displayName: 'Residence',
          interiorTitle: 'Town Home',
          ownerResidentId: undefined,
          ownerResidentRole: 'resident',
        })
      )
        continue;
    }
    lots.shift();
    const kind: TownOutdoorKind =
      roll < 0.05
        ? 'vacant'
        : roll < 0.2
          ? 'construction'
          : roll < 0.35
            ? 'ruins'
            : lot.district === 'residentialStreet' && roll < 0.65
              ? 'garden'
              : 'park';
    plan.features.push({
      kind,
      roomId: lot.roomId,
      bounds: { ...lot.bounds },
      facesSouth: lot.facesSouth,
    });
  }
  const guild = town.buildings.find((building) => building.kind === 'guildAccess');
  if (guild) {
    const home = buildings.find((building) => building.kind === 'residentialHome');
    if (!home) throw new Error(`No residential guild site in ${town.id}`);
    // The reserved outer gap next to a residential building is not a lot.
    const roomId = home.roomId;
    const x = home.bounds.left - 1;
    const y = home.bounds.top + Math.floor(home.bounds.height / 2);
    buildings.push({
      ...guild,
      roomId,
      district: home.district,
      door: { x, y },
      bounds: { left: x, top: y, width: 1, height: 1 },
    });
  }
  return { plan, buildings };
}
