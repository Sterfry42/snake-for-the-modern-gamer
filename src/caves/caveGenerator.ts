import type { GridConfig } from '../config/gameConfig.js';
import type { Vector2Like } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { hashString } from '../world/generation/worldHash.js';
import { tryPlaceGoblinCamp } from '../world/goblinCamp.js';
import { tryPlaceQuestHouse } from '../world/questHouse.js';
import { tryPlaceShrine } from '../world/shrine.js';
import { tryPlaceSnakeMcDonalds } from '../world/snakeMcDonalds.js';
import type { RoomSnapshot } from '../world/types.js';
import { rowsToStrings } from '../world/structurePlacement.js';
import { tryPlaceVillage } from '../world/village.js';
import {
  CAVE_EXIT_TILE,
  CAVE_ZONE_ORIGIN_ID,
  type CaveGenerationResult,
  type CaveInstance,
  type CaveInstanceSaveData,
  type CaveTemplateId,
} from './caveTypes.js';
import { CAVE_STRUCTURE_TABLE, getCaveTemplate } from './caveTemplates.js';
import { expeditionPortals, expeditionZones, expeditionChamber } from './caveExpedition.js';
import { localRoomKey, parseSubworldRoomId } from '../world/subworldAddress.js';

const CAVE_BACKGROUND = 0x17141d;
const CAVE_WALL = 0x40384f;
const CAVE_WALL_OUTLINE = 0x0d0b12;

export function generateCave(args: {
  caveId: string;
  parentRoomId: string;
  templateId: CaveTemplateId;
  grid: GridConfig;
  worldSeed: string;
  returnPosition: Vector2Like;
  save?: CaveInstanceSaveData;
}): CaveGenerationResult {
  const { caveId, parentRoomId, templateId, grid, worldSeed, returnPosition, save } = args;
  const address = parseSubworldRoomId(caveId);
  const instanceId = address?.instanceId ?? caveId;
  const zoneId = address ? localRoomKey(address.local) : CAVE_ZONE_ORIGIN_ID;
  const zones = expeditionZones(templateId);
  const zone = zones?.[zoneId];
  if (zoneId !== CAVE_ZONE_ORIGIN_ID && !zone) throw new Error(`Unknown cave zone ${caveId}`);
  const seed = hashString(`${worldSeed}:${caveId}:${templateId}`);
  const rng = createRng(`${seed}`);
  const template = getCaveTemplate(templateId);
  const layout = createBaseCaveLayout(grid);
  const spawn = { x: Math.floor(grid.cols / 2), y: grid.rows - 3 };
  const exit = { x: Math.floor(grid.cols / 2), y: grid.rows - 2 };
  clearAround(layout, spawn, 2);
  clearAround(layout, exit, 1);
  setTile(layout, exit.x, exit.y, CAVE_EXIT_TILE);

  const room: RoomSnapshot = {
    id: caveId,
    layout: rowsToStrings(layout),
    portals: [],
    biomeId: 'verdigris-basin',
    biomeTitle: template.label,
    backgroundColor: CAVE_BACKGROUND,
    wallColor: CAVE_WALL,
    wallOutlineColor: CAVE_WALL_OUTLINE,
    cave: {
      id: instanceId,
      parentRoomId,
      templateId,
      zoneId,
      exit,
      spawn,
      boundaryMode: template.boundaryMode,
      state: save?.state ?? 'available',
    },
  };

  if (zone && zones) {
    // Wide connected chambers. Preserve the original entrance and the deep exit only.
    if (templateId === 'undergroundRacetrack') {
      const cx = Math.floor(grid.cols / 2);
      const cy = Math.floor(grid.rows / 2);
      // Nine-tile openings allow rotated three-tile car hulls to cross continuously.
      for (let offset = -4; offset <= 4; offset++) {
        if (zone.exits.north) setTile(layout, cx + offset, 0, '.');
        if (zone.exits.south) setTile(layout, cx + offset, grid.rows - 1, '.');
        if (zone.exits.west) setTile(layout, 0, cy + offset, '.');
        if (zone.exits.east) setTile(layout, grid.cols - 1, cy + offset, '.');
      }
      room.backgroundColor = 0x38343a;
      room.wallColor = 0x65515a;
    } else {
      room.portals = expeditionPortals(instanceId, zone, zones, grid.cols, grid.rows);
      for (const portal of room.portals) setTile(layout, portal.x, portal.y, 'H');
    }
    const chamber = expeditionChamber(templateId, zoneId);
    if (chamber) {
      room.biomeTitle = `${template.label}: ${chamber.title}`;
      room.backgroundColor = chamber.background;
      room.wallColor = chamber.wall;
      // Reserve a cross-shaped passage and a broad strip around all entrances.
      for (let y = 4; y < grid.rows - 7; y++) {
        for (let x = 4; x < grid.cols - 4; x++) {
          const cx = Math.floor(grid.cols / 2),
            cy = Math.floor(grid.rows / 2);
          if (
            Math.abs(x - cx) <= 5 ||
            Math.abs(y - cy) <= 3 ||
            room.portals.some((portal) => Math.abs(x - portal.x) + Math.abs(y - portal.y) < 5)
          )
            continue;
          const value = rng();
          if (value < chamber.density) setTile(layout, x, y, chamber.water ? '~' : '#');
        }
      }
      if (chamber.cache && !save?.rewardClaimed) {
        room.treasure = { x: Math.floor(grid.cols / 2), y: Math.floor(grid.rows / 2) };
      }
    }
  } else if (templateId === 'lakeTreasure') {
    stampLakeTreasure(room, layout, rng, save);
  } else if (templateId === 'pitchBlackTreasure') {
    stampPitchBlackTreasure(room, layout, grid, save);
  } else if (templateId === 'simpleTreasure') {
    room.treasure = save?.rewardClaimed ? undefined : { x: Math.floor(grid.cols / 2), y: 8 };
  } else if (templateId === 'caveDweller') {
    stampCaveDweller(room, layout, save);
  } else if (templateId === 'monsterDen') {
    room.treasure = save?.rewardClaimed ? undefined : { x: Math.floor(grid.cols / 2), y: 6 };
    room.cave!.lockedReward = !save?.rewardClaimed;
    room.cave!.enemyCount = 3 + Math.floor(rng() * 3);
    stampPillars(layout, grid);
  } else if (templateId === 'randomStructureRoom') {
    stampRandomStructureRoom(room, layout, rng);
  } else if (templateId === 'targetingGallery') {
    stampTargetingGallery(room, layout, grid, save);
  } else if (templateId === 'echoMaze') {
    stampEchoMaze(room, layout, grid, rng, save);
  } else if (templateId === 'floodedTreasury') {
    stampFloodedTreasury(room, layout, rng, save);
  } else if (templateId === 'shrineOfBadProbability') {
    stampShrineOfBadProbability(room, layout, grid, rng, save);
  } else if (templateId === 'fossilDigSite') {
    stampFossilDigSite(room, layout, grid, save);
  } else {
    stampAppleRush(layout, grid, rng);
  }

  clearAround(layout, exit, 1);
  const externalExit =
    !zones ||
    zoneId === CAVE_ZONE_ORIGIN_ID ||
    (templateId === 'deepPassage' && zoneId === '0,0,-5');
  setTile(layout, exit.x, exit.y, externalExit ? CAVE_EXIT_TILE : '.');
  room.layout = rowsToStrings(layout);
  const instance: CaveInstance = {
    id: instanceId,
    parentRoomId,
    seed,
    templateId,
    state: save?.state ?? 'available',
    returnPosition,
    zones: zones ?? {
      [CAVE_ZONE_ORIGIN_ID]: {
        id: CAVE_ZONE_ORIGIN_ID,
        localCoord: { x: 0, y: 0, z: 0 },
        templateId,
        completed: save?.state === 'completed' || save?.state === 'collapsed',
        exits: {},
      },
    },
  };
  return { instance, room, spawn, exit };
}

export function isCaveRoomId(roomId: string): boolean {
  return roomId.startsWith('cave:');
}

export function getCaveRoomOrigin(roomId: string): Vector2Like {
  void roomId;
  return { x: 0, y: 0 };
}

export function createDefaultCaveSave(
  caveId: string,
  parentRoomId: string,
  templateId: CaveTemplateId,
): CaveInstanceSaveData {
  return {
    id: caveId,
    parentRoomId,
    templateId,
    state: 'available',
    collectedItemIds: [],
    openedChestIds: [],
    killedEnemyIds: [],
    rewardClaimed: false,
    discoveredZones: [CAVE_ZONE_ORIGIN_ID],
  };
}

function createBaseCaveLayout(grid: GridConfig): string[][] {
  return Array.from({ length: grid.rows }, (_, y) =>
    Array.from({ length: grid.cols }, (_, x) =>
      x === 0 || y === 0 || x === grid.cols - 1 || y === grid.rows - 1 ? '#' : '.',
    ),
  );
}

function stampAppleRush(layout: string[][], grid: GridConfig, rng: () => number): void {
  for (let i = 0; i < 26; i += 1) {
    const x = 3 + Math.floor(rng() * (grid.cols - 6));
    const y = 3 + Math.floor(rng() * (grid.rows - 9));
    if (Math.abs(x - Math.floor(grid.cols / 2)) <= 2 && y > grid.rows - 8) {
      continue;
    }
    setTile(layout, x, y, i % 4 === 0 ? '#' : '.');
  }
}

function stampLakeTreasure(
  room: RoomSnapshot,
  layout: string[][],
  rng: () => number,
  save?: CaveInstanceSaveData,
): void {
  const collected = new Set(save?.collectedItemIds ?? []);
  const centerX = Math.floor(layout[0]!.length / 2);
  for (let y = 5; y <= 13; y += 1) {
    const half = y === 5 || y === 13 ? 5 : y === 6 || y === 12 ? 7 : 8;
    for (let x = centerX - half; x <= centerX + half; x += 1) {
      setTile(layout, x, y, '~');
    }
  }
  const water = collectTiles(layout, '~');
  shuffle(water, rng);
  const items = water
    .slice(0, 4)
    .map((position, index) => ({ id: `lake-${index}`, ...position }))
    .filter((item) => !collected.has(item.id));
  room.cave!.lakeRewards = items;
}

function stampCaveDweller(
  room: RoomSnapshot,
  layout: string[][],
  save?: CaveInstanceSaveData,
): void {
  const x = Math.floor(layout[0]!.length / 2);
  const y = 8;
  setTile(layout, x, y, 'G');
  room.questGiver = {
    id: `cave-dweller:${room.id}`,
    name: 'Cave Dweller',
    x,
    y,
  };
  room.cave!.dwellerRewardClaimed = Boolean(save?.rewardClaimed);
}

function stampRandomStructureRoom(room: RoomSnapshot, layout: string[][], rng: () => number): void {
  const selected = pickStructure(rng);
  const attempts = [
    selected,
    ...CAVE_STRUCTURE_TABLE.map((entry) => entry.structureId).filter((id) => id !== selected),
  ];
  const forbiddenCells = createCaveStructureForbiddenCells(room);

  for (const structureId of attempts) {
    if (tryStampCaveStructure(room, layout, structureId, rng, forbiddenCells)) {
      room.cave!.forcedStructureId = structureId;
      return;
    }
  }

  room.treasure = { x: Math.floor(layout[0]!.length / 2), y: 8 };
  room.cave!.forcedStructureId = 'fallbackTreasure';
}

function stampPillars(layout: string[][], grid: GridConfig): void {
  const points = [
    { x: 8, y: 7 },
    { x: grid.cols - 9, y: 7 },
    { x: 8, y: 14 },
    { x: grid.cols - 9, y: 14 },
  ];
  for (const point of points) {
    setTile(layout, point.x, point.y, '#');
  }
}

function stampPitchBlackTreasure(
  room: RoomSnapshot,
  layout: string[][],
  grid: GridConfig,
  save?: CaveInstanceSaveData,
): void {
  const centerX = Math.floor(grid.cols / 2);
  for (let y = 4; y <= grid.rows - 7; y += 3) {
    for (let x = 3; x < grid.cols - 3; x += 1) {
      const gap = y % 2 === 0 ? centerX - 5 : centerX + 5;
      if (Math.abs(x - gap) <= 1) continue;
      setTile(layout, x, y, '#');
    }
  }
  for (let x = 6; x <= grid.cols - 7; x += 6) {
    for (let y = 5; y < grid.rows - 8; y += 1) {
      if (Math.abs(y - (grid.rows - 5)) <= 2 || y % 7 === 0) continue;
      setTile(layout, x, y, '#');
    }
  }
  clearAround(layout, { x: centerX, y: grid.rows - 3 }, 3);
  clearAround(layout, { x: centerX, y: 5 }, 2);
  room.treasure = save?.rewardClaimed ? undefined : { x: centerX, y: 5 };
}

function stampTargetingGallery(
  room: RoomSnapshot,
  layout: string[][],
  grid: GridConfig,
  save?: CaveInstanceSaveData,
): void {
  const centerX = Math.floor(grid.cols / 2);
  for (let y = 4; y <= grid.rows - 7; y += 3) {
    for (const x of [centerX - 8, centerX - 4, centerX + 4, centerX + 8]) {
      setTile(layout, x, y, '#');
    }
  }
  for (let y = 3; y <= grid.rows - 8; y += 4) {
    setTile(layout, centerX - 1, y, '#');
    setTile(layout, centerX + 1, y, '#');
  }
  room.treasure = save?.rewardClaimed ? undefined : { x: centerX, y: 5 };
}

function stampEchoMaze(
  room: RoomSnapshot,
  layout: string[][],
  grid: GridConfig,
  rng: () => number,
  save?: CaveInstanceSaveData,
): void {
  const minX = 3;
  const minY = 3;
  const maxX = grid.cols - 4 - ((grid.cols - 4 - minX) % 2);
  const maxY = grid.rows - 6 - ((grid.rows - 6 - minY) % 2);
  for (let y = minY - 1; y <= maxY + 1; y += 1) {
    for (let x = minX - 1; x <= maxX + 1; x += 1) setTile(layout, x, y, '#');
  }

  const cells: Vector2Like[] = [];
  for (let y = minY; y <= maxY; y += 2) {
    for (let x = minX; x <= maxX; x += 2) cells.push({ x, y });
  }
  const start = cells.reduce((best, cell) =>
    Math.abs(cell.x - Math.floor(grid.cols / 2)) + Math.abs(cell.y - maxY) <
    Math.abs(best.x - Math.floor(grid.cols / 2)) + Math.abs(best.y - maxY)
      ? cell
      : best,
  );
  const visited = new Set<string>([`${start.x},${start.y}`]);
  const stack = [start];
  setTile(layout, start.x, start.y, '.');
  while (stack.length > 0) {
    const current = stack[stack.length - 1]!;
    const neighbors = [
      { x: current.x + 2, y: current.y },
      { x: current.x - 2, y: current.y },
      { x: current.x, y: current.y + 2 },
      { x: current.x, y: current.y - 2 },
    ].filter(
      (cell) =>
        cell.x >= minX &&
        cell.x <= maxX &&
        cell.y >= minY &&
        cell.y <= maxY &&
        !visited.has(`${cell.x},${cell.y}`),
    );
    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }
    const next = neighbors[Math.floor(rng() * neighbors.length)]!;
    setTile(layout, (current.x + next.x) / 2, (current.y + next.y) / 2, '.');
    setTile(layout, next.x, next.y, '.');
    visited.add(`${next.x},${next.y}`);
    stack.push(next);
  }

  for (let y = start.y; y < grid.rows - 3; y += 1) setTile(layout, start.x, y, '.');
  const treasure = cells.reduce((best, cell) =>
    Math.abs(cell.x - grid.cols / 2) + Math.abs(cell.y - grid.rows / 2) <
    Math.abs(best.x - grid.cols / 2) + Math.abs(best.y - grid.rows / 2)
      ? cell
      : best,
  );
  room.treasure = save?.rewardClaimed ? undefined : { ...treasure };
}

function stampFloodedTreasury(
  room: RoomSnapshot,
  layout: string[][],
  rng: () => number,
  save?: CaveInstanceSaveData,
): void {
  const collected = new Set(save?.collectedItemIds ?? []);
  const centerX = Math.floor(layout[0]!.length / 2);
  for (let y = 4; y <= 14; y += 1) {
    for (let x = centerX - 9; x <= centerX + 9; x += 1) {
      if (x === centerX || (y >= 9 && y <= 11 && Math.abs(x - centerX) <= 3)) {
        continue;
      }
      if ((x + y) % 3 !== 0) {
        setTile(layout, x, y, '~');
      }
    }
  }
  const water = collectTiles(layout, '~');
  shuffle(water, rng);
  room.cave!.lakeRewards = water
    .slice(0, 4)
    .map((position, index) => ({ id: `flood-${index}`, ...position }))
    .filter((item) => !collected.has(item.id));
  room.treasure = save?.rewardClaimed ? undefined : { x: centerX, y: 9 };
}

function stampShrineOfBadProbability(
  room: RoomSnapshot,
  layout: string[][],
  grid: GridConfig,
  rng: () => number,
  save?: CaveInstanceSaveData,
): void {
  const centerX = Math.floor(grid.cols / 2);
  const centerY = 7;
  const placed = tryStampCaveStructure(
    room,
    layout,
    'shrine',
    rng,
    createCaveStructureForbiddenCells(room),
  );
  if (placed) {
    room.cave!.forcedStructureId = 'shrine';
  } else {
    setTile(layout, centerX, centerY, 'S');
  }
  for (const point of [
    { x: centerX - 6, y: centerY + 4 },
    { x: centerX + 6, y: centerY + 4 },
    { x: centerX - 8, y: centerY - 2 },
    { x: centerX + 8, y: centerY - 2 },
  ]) {
    setTile(layout, point.x, point.y, '#');
  }
  room.treasure = save?.rewardClaimed ? undefined : { x: centerX, y: 4 };
}

function stampFossilDigSite(
  room: RoomSnapshot,
  layout: string[][],
  grid: GridConfig,
  save?: CaveInstanceSaveData,
): void {
  const centerX = Math.floor(grid.cols / 2);
  for (let y = 5; y <= 14; y += 1) {
    const left = centerX - 10 + (y % 3);
    const right = centerX + 10 - (y % 3);
    setTile(layout, left, y, '#');
    setTile(layout, right, y, '#');
    if (y % 2 === 0) {
      setTile(layout, centerX - 2, y, '#');
      setTile(layout, centerX + 2, y, '#');
    }
  }
  room.treasure = save?.rewardClaimed ? undefined : { x: centerX, y: 6 };
}

function pickStructure(rng: () => number): string {
  const total = CAVE_STRUCTURE_TABLE.reduce((sum, entry) => sum + entry.weight, 0);
  let cursor = rng() * total;
  for (const entry of CAVE_STRUCTURE_TABLE) {
    cursor -= entry.weight;
    if (cursor <= 0) {
      return entry.structureId;
    }
  }
  return 'shrine';
}

function tryStampCaveStructure(
  room: RoomSnapshot,
  layout: string[][],
  structureId: string,
  rng: () => number,
  forbiddenCells: ReadonlySet<string>,
): boolean {
  const grid = { cols: layout[0]?.length ?? 0, rows: layout.length, cell: 24 };
  const options = { forbiddenCells, margin: 2 };
  switch (structureId) {
    case 'snakeMcDonalds': {
      const placement = tryPlaceSnakeMcDonalds(layout, grid, rng, options);
      if (!placement) return false;
      room.snakeMcDonalds = placement;
      return true;
    }
    case 'goblinCamp': {
      const placement = tryPlaceGoblinCamp(layout, grid, rng, options);
      if (!placement) return false;
      room.goblinCamp = placement;
      return true;
    }
    case 'shrine': {
      const placement = tryPlaceShrine(layout, grid, rng, options);
      if (!placement) return false;
      room.shrine = placement;
      room.questGiver = placement.maiden;
      return true;
    }
    case 'questHouse': {
      const placement = tryPlaceQuestHouse(layout, grid, rng, options);
      if (!placement) return false;
      room.questGiver = placement.questGiver;
      return true;
    }
    case 'villageShop': {
      const placement = tryPlaceVillage(layout, grid, rng, 'verdigris-basin', options);
      if (!placement) return false;
      room.questGiver = placement.questGiver;
      room.village = placement.village;
      return true;
    }
    default:
      return false;
  }
}

function createCaveStructureForbiddenCells(room: RoomSnapshot): ReadonlySet<string> {
  const cells = new Set<string>();
  const spawn = room.cave?.spawn;
  const exit = room.cave?.exit;
  if (spawn) {
    addForbiddenRadius(cells, spawn, 3);
  }
  if (exit) {
    addForbiddenRadius(cells, exit, 3);
  }
  if (spawn && exit) {
    const minY = Math.min(spawn.y, exit.y);
    const maxY = Math.max(spawn.y, exit.y);
    for (let y = minY - 1; y <= maxY + 1; y += 1) {
      for (let x = spawn.x - 2; x <= spawn.x + 2; x += 1) {
        cells.add(`${x},${y}`);
      }
    }
  }
  return cells;
}

function addForbiddenRadius(cells: Set<string>, center: Vector2Like, radius: number): void {
  for (let y = center.y - radius; y <= center.y + radius; y += 1) {
    for (let x = center.x - radius; x <= center.x + radius; x += 1) {
      cells.add(`${x},${y}`);
    }
  }
}

function clearAround(layout: string[][], center: Vector2Like, radius: number): void {
  for (let y = center.y - radius; y <= center.y + radius; y += 1) {
    for (let x = center.x - radius; x <= center.x + radius; x += 1) {
      if (layout[y]?.[x] && x > 0 && y > 0 && y < layout.length - 1 && x < layout[y]!.length - 1) {
        setTile(layout, x, y, '.');
      }
    }
  }
}

function setTile(layout: string[][], x: number, y: number, tile: string): void {
  if (!layout[y]?.[x]) {
    return;
  }
  layout[y]![x] = tile;
}

function collectTiles(layout: readonly string[][], tile: string): Vector2Like[] {
  const positions: Vector2Like[] = [];
  for (let y = 0; y < layout.length; y += 1) {
    for (let x = 0; x < (layout[y]?.length ?? 0); x += 1) {
      if (layout[y]?.[x] === tile) positions.push({ x, y });
    }
  }
  return positions;
}

function shuffle<T>(items: T[], rng: () => number): void {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex]!, items[index]!];
  }
}
