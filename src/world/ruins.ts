import type { GridConfig } from '../config/gameConfig.js';
import {
  LAYER_ENTRANCE_TILE,
  LAYER_EXIT_TILE,
  type LayerEntrance,
  type LayerInstance,
} from '../layers/layerTypes.js';
import { vectorKey } from '../core/math.js';
import type { RoomArea, RoomSnapshot } from './types.js';
import type { RoomGenerationContext } from './generation/types.js';
import type {
  MultiRoomStructurePlacement,
  TownRoomMembership,
} from './generation/multiRoomStructures.js';
import type { EdgeSide } from './generation/edgeAccess.js';
import { formatRoomId, parseRoomId } from './roomAddress.js';
import { hashChance, hashString } from './generation/worldHash.js';
import { mergeProtectedCells } from './generation/edgeAccess.js';
import { TOWN_GATE_WIDTH } from './town.js';

export type RuinKind =
  | 'house'
  | 'fort'
  | 'ancientTemple'
  | 'church'
  | 'wizardTower'
  | 'townBuilding'
  | 'townOutdoorFeature';

export type StandaloneRuinKind = Exclude<RuinKind, 'townBuilding' | 'townOutdoorFeature'>;

export type RuinProp =
  | 'rubble'
  | 'brokenBeam'
  | 'brokenPillar'
  | 'pew'
  | import('../cult/church.js').SymbolId
  | 'brokenPew'
  | 'ivy'
  | 'crackedFloor'
  | 'brokenGate'
  | 'stainedGlass'
  | 'rune'
  | 'altar'
  | 'headstone'
  | 'candle'
  | 'book'
  | 'bookshelf'
  | 'crystal'
  | 'potion'
  | 'brazier'
  | 'crate'
  | 'chest';

export interface RuinDecoration {
  variant: RuinProp | null;
  floor?: 'stone' | 'road' | 'arcane';
}

/** Stable ownership of generated geometry, independent of player-placed structures. */
export interface RuinSite {
  id: string;
  kind: RuinKind;
  bounds: RoomArea;
  condition: 'ruined' | 'intact' | 'cleared';
  originalKind?: string;
  style?: 'chapel' | 'church' | 'desecrated';
  /** Local generated cells that can be cleared together. */
  cells: Array<{ x: number; y: number }>;
}

export interface WizardTowerMetadata {
  siteId: string;
  rootRoomId: string;
  floor: 1 | 2 | 3;
  defeated?: boolean;
}

export interface RuinedTown {
  bench?: { x: number; y: number };
  id: string;
  name?: string;
  role: TownRoomMembership['role'];
  district?: TownRoomMembership['district'];
  footprint: MultiRoomStructurePlacement['bounds'];
  breachedSides: EdgeSide[];
  brokenGates: EdgeSide[];
  occupation: 'abandoned' | 'bandits';
}

const OFFSETS = {
  north: [0, -1],
  south: [0, 1],
  west: [-1, 0],
  east: [1, 0],
} as const;

export function isRuinedTownPlacement(
  placement: MultiRoomStructurePlacement | undefined | null,
  terrainVersion: number,
): boolean {
  if (!placement || terrainVersion < 4 || placement.anchor.z !== 0) return false;
  // Preserve the early-game civic network; the condition is town-wide and seed-stable.
  if (Math.max(Math.abs(placement.anchor.x), Math.abs(placement.anchor.y)) < 10) return false;
  return hashChance(hashString(`${placement.id}:abandoned:v1`), 12);
}

function localCells(bounds: RoomArea): Array<{ x: number; y: number }> {
  const cells: Array<{ x: number; y: number }> = [];
  for (let y = bounds.top; y < bounds.top + bounds.height; y += 1) {
    for (let x = bounds.left; x < bounds.left + bounds.width; x += 1) cells.push({ x, y });
  }
  return cells;
}

function siteRoll(id: string, x: number, y: number): number {
  return hashString(`${id}:${x},${y}`) % 100;
}

function workbench(layout: string[][], sites: RuinSite[]) {
  const reserved = new Set(sites.flatMap((site) => site.cells.map(vectorKey)));
  const midX = layout[0]!.length / 2,
    midY = layout.length / 2;
  let best,
    dist = Infinity;
  for (let y = 2; y < layout.length - 2; y++)
    for (let x = 2; x < layout[y]!.length - 2; x++) {
      if (layout[y]![x] !== '.' || reserved.has(vectorKey({ x, y }))) continue;
      const d = Math.abs(x - midX) + Math.abs(y - midY);
      if (d < dist) {
        best = { x, y };
        dist = d;
      }
    }
  return best;
}
/** Both rooms independently select precisely the same opening on their shared edge. */
export function ruinedTownBreach(
  townId: string,
  roomId: string,
  side: EdgeSide,
  grid: Pick<GridConfig, 'cols' | 'rows'>,
): { start: number; width: number } | undefined {
  const coord = parseRoomId(roomId);
  const [dx, dy] = OFFSETS[side];
  const otherId = formatRoomId({ x: coord.x + dx, y: coord.y + dy, z: coord.z });
  const pair = [roomId, otherId].sort().join('|');
  const key = `${townId}:breach:${pair}`;
  const span = side === 'north' || side === 'south' ? grid.cols : grid.rows;
  if (span < 18 || !hashChance(hashString(key), 65)) return undefined;
  const width = 3 + (hashString(`${key}:width`) % 3);
  const starts = Array.from({ length: span - width - 9 }, (_, i) => i + 5).filter(
    (start) => start + width < Math.floor(span / 2) - 2 || start > Math.floor(span / 2) + 2,
  );
  if (!starts.length) return undefined;
  return { start: starts[hashString(`${key}:position`) % starts.length]!, width };
}

function edgeCell(side: EdgeSide, along: number, depth: number, grid: GridConfig) {
  return {
    x: side === 'west' ? depth : side === 'east' ? grid.cols - 1 - depth : along,
    y: side === 'north' ? depth : side === 'south' ? grid.rows - 1 - depth : along,
  };
}

/**
 * Project a normal modular plan into abandoned geometry. Never expose a live TownStructure:
 * its runtime services, safety, residents, guild and gates must not materialize.
 */
export function projectRuinedTown(
  room: RoomSnapshot,
  membership: TownRoomMembership,
  grid: GridConfig,
  externalSides: readonly EdgeSide[],
  gateSides: readonly EdgeSide[],
): RoomSnapshot {
  const town = room.town;
  const coord = parseRoomId(room.id);
  const layout = room.layout.map((row) => [...row]);
  const decorations: Record<string, RuinDecoration> = {};
  const sites: RuinSite[] = [];
  const set = (x: number, y: number, tile: string) => {
    if (layout[y]?.[x] !== undefined) layout[y]![x] = tile;
  };
  const decorate = (
    x: number,
    y: number,
    variant: RuinProp | null,
    floor?: RuinDecoration['floor'],
  ) => {
    decorations[vectorKey({ x, y })] = { variant, floor };
  };
  // E/W and furniture glyphs are tagged safe; preserve their appearance, not their gameplay.
  if (membership.role === 'inside') {
    for (let y = 0; y < grid.rows; y += 1) {
      for (let x = 0; x < grid.cols; x += 1) {
        const tile = layout[y]?.[x];
        if (!tile || tile === '#' || tile === '~' || tile === '%' || tile === 'O') continue;
        if (tile === 'E' || tile === 'W') {
          decorate(
            x,
            y,
            siteRoll(membership.placement.id, x + grid.cols * coord.x, y + grid.rows * coord.y) < 9
              ? 'crackedFloor'
              : null,
            tile === 'E' ? 'road' : 'stone',
          );
        } else if (tile !== '.') {
          decorate(x, y, tile === 'P' ? 'ivy' : tile === 'G' || tile === 'N' ? null : 'rubble');
        }
        set(x, y, '.');
      }
    }
    for (const building of town?.buildings ?? []) {
      if (building.roomId !== room.id || building.kind === 'gatehouse' || !building.templateId)
        continue;
      const cells = localCells(building.bounds).filter(
        ({ x, y }) => layout[y]?.[x] !== undefined && layout[y]?.[x] !== '~',
      );
      const id = building.id;
      sites.push({
        id,
        kind: 'townBuilding',
        originalKind: building.kind,
        bounds: { ...building.bounds },
        cells,
        condition: 'ruined',
      });
      for (const { x, y } of cells) {
        const tile = layout[y]?.[x];
        if (!tile || tile === '~') continue;
        const roll = siteRoll(id, x, y);
        const door = x === building.door.x && y === building.door.y;
        if (tile === '#' && !door && roll >= 34) continue;
        set(x, y, '.');
        decorate(
          x,
          y,
          door
            ? null
            : tile === '#'
              ? 'rubble'
              : roll < 14
                ? 'brokenBeam'
                : roll < 24
                  ? 'ivy'
                  : roll < 35
                    ? 'crackedFloor'
                    : null,
          'stone',
        );
      }
    }
    for (const feature of town?.modularPlan?.features ?? []) {
      if (feature.roomId !== room.id) continue;
      const cells = localCells(feature.bounds).filter(
        ({ x, y }) => layout[y]?.[x] !== undefined && layout[y]?.[x] !== '~',
      );
      const id = `${town!.id}:feature:${feature.kind}:${room.id}:${feature.bounds.left},${feature.bounds.top}`;
      sites.push({
        id,
        kind: 'townOutdoorFeature',
        originalKind: feature.kind,
        bounds: { ...feature.bounds },
        cells,
        condition: 'ruined',
      });
      for (const { x, y } of cells) {
        const tile = layout[y]?.[x];
        if (!tile || tile === '~') continue;
        const roll = siteRoll(id, x, y);
        if (tile === '#' && roll >= 38) continue;
        set(x, y, '.');
        decorate(
          x,
          y,
          feature.kind === 'graveyard' && roll < 22
            ? 'headstone'
            : roll < 24
              ? 'ivy'
              : roll < 37
                ? 'rubble'
                : null,
          feature.kind === 'garage' ? 'stone' : undefined,
        );
      }
    }
  } else {
    // Exterior gate guards are stamped into the original template too.
    for (let y = 0; y < grid.rows; y += 1) {
      for (let x = 0; x < grid.cols; x += 1) {
        if (layout[y]?.[x] === 'G') set(x, y, '.');
      }
    }
  }
  const breachedSides: EdgeSide[] = [];
  for (const side of externalSides) {
    const breach = ruinedTownBreach(membership.placement.id, room.id, side, grid);
    if (!breach) continue;
    breachedSides.push(side);
    for (let i = 0; i < breach.width; i += 1) {
      for (let depth = 0; depth < 5; depth += 1) {
        const { x, y } = edgeCell(side, breach.start + i, depth, grid);
        set(x, y, '.');
        if (depth === 1 && (i === 0 || i === breach.width - 1)) decorate(x, y, 'rubble');
        else delete decorations[vectorKey({ x, y })];
      }
    }
  }
  for (const side of gateSides) {
    const span = side === 'north' || side === 'south' ? grid.cols : grid.rows;
    const start = Math.floor(span / 2) - Math.floor(TOWN_GATE_WIDTH / 2);
    for (let i = 0; i < TOWN_GATE_WIDTH; i += 1) {
      for (let depth = 0; depth < 5; depth += 1) {
        const { x, y } = edgeCell(side, start + i, depth, grid);
        set(x, y, '.');
        decorate(
          x,
          y,
          depth === 1 && (i === 0 || i === TOWN_GATE_WIDTH - 1) ? 'brokenGate' : null,
          'road',
        );
      }
    }
  }
  const bench = membership.role === 'inside' ? workbench(layout, sites) : undefined;
  return {
    ...room,
    ...(room.chasm
      ? {
          chasm: {
            ...room.chasm,
            mask: layout.map((row) => row.map((tile) => (tile === '~' ? '1' : '0')).join('')),
          },
        }
      : {}),
    layout: layout.map((row) => row.join('')),
    town: undefined,
    townPerimeter: undefined,
    layerEntrances: membership.role === 'inside' ? undefined : room.layerEntrances,
    garage: membership.role === 'inside' ? undefined : room.garage,
    ruins: sites,
    ruinDecorations: decorations,
    ruinedTown: {
      bench,
      id: membership.placement.id,
      name: town?.name,
      role: membership.role,
      district: membership.district,
      footprint: { ...membership.placement.bounds },
      breachedSides,
      brokenGates: [...gateSides],
      occupation: hashChance(hashString(`${membership.placement.id}:occupation:v1`), 45)
        ? 'bandits'
        : 'abandoned',
    },
  };
}

/** Optional single-room structures stamp only entirely unreserved, empty terrain. */
export function tryPlaceWorldRuin(
  context: Pick<
    RoomGenerationContext,
    | 'roomId'
    | 'grid'
    | 'layout'
    | 'canvas'
    | 'protectedCells'
    | 'spawnGuard'
    | 'temperatureReliefs'
    | 'ruins'
    | 'ruinDecorations'
  >,
  seed: string,
  forcedKind?: StandaloneRuinKind,
  terrainVersion = 5,
): boolean {
  const id = `${seed}:ruin:${context.roomId}`;
  const roll = hashString(id) % 1000;
  // Add 30 previously unused rolls without reshuffling v4 sites or consuming RNG.
  const extraChurch = terrainVersion >= 5 && roll >= 95 && roll < 125;
  if (!forcedKind && roll >= 95 && !extraChurch) return false;
  const kind: StandaloneRuinKind =
    forcedKind ??
    (roll < 8
      ? 'wizardTower'
      : roll < 23 || extraChurch
        ? 'church'
        : roll < 40
          ? 'fort'
          : roll < 57
            ? 'ancientTemple'
            : 'house');
  const style =
    kind === 'church'
      ? (['chapel', 'church', 'desecrated'] as const)[hashString(`${id}:style`) % 3]
      : undefined;
  const width = kind === 'church' ? (style === 'chapel' ? 11 : 15) : kind === 'fort' ? 15 : 11;
  const height =
    kind === 'church'
      ? style === 'chapel'
        ? 11
        : 14
      : kind === 'fort'
        ? 13
        : kind === 'house'
          ? 9
          : 11;
  const { cols, rows } = context.grid;
  if (cols < width + 10 || rows < height + 10) return false;
  const reliefCells = new Set(context.temperatureReliefs?.map(vectorKey));
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const left = 5 + (hashString(`${id}:x:${attempt}`) % (cols - width - 9));
    const top = 5 + (hashString(`${id}:y:${attempt}`) % (rows - height - 9));
    const bounds = { left, top, width, height };
    // Reject blocked footprints before allocating their cell objects.
    let blocked = false;
    for (let y = top; y < top + height && !blocked; y++) {
      for (let x = left; x < left + width; x++) {
        if (context.layout[y]?.[x] !== '.') {
          blocked = true;
          break;
        }
        const key = vectorKey({ x, y });
        if (
          context.protectedCells?.has(key) ||
          context.spawnGuard?.protected.has(key) ||
          reliefCells.has(key)
        ) {
          blocked = true;
          break;
        }
      }
    }
    if (blocked) continue;
    const cells = localCells(bounds);
    const site: RuinSite = {
      id: `ruin:${context.roomId}:${hashString(id).toString(36)}`,
      kind,
      bounds,
      condition: kind === 'wizardTower' ? 'intact' : 'ruined',
      style,
      cells: [],
    };
    const decorations: Record<string, RuinDecoration> = {};
    const center = Math.floor(width / 2);
    const inFootprint = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= width || y >= height) return false;
      if (kind === 'wizardTower')
        return (
          Math.min(x + y, width - 1 - x + y, x + height - 1 - y, width + height - 2 - x - y) >= 3
        );
      if (kind === 'church')
        return (
          (Math.abs(x - center) <= (style === 'chapel' ? 3 : 4) && y >= 1 && y < height - 1) ||
          (style !== 'chapel' && Math.abs(y - 6) <= 2 && x >= 2 && x < width - 2)
        );
      return true;
    };
    for (const { x, y } of cells) {
      const lx = x - left;
      const ly = y - top;
      const inside = inFootprint(lx, ly);
      const key = vectorKey({ x, y });
      if (!inside) {
        if (
          kind === 'church' &&
          (lx === 1 || lx === width - 2) &&
          ly >= 3 &&
          ly < height - 2 &&
          ly % 3 === 0
        ) {
          site.cells.push({ x, y });
          decorations[key] = { variant: 'headstone' };
        }
        continue;
      }
      site.cells.push({ x, y });
      const edge =
        !inFootprint(lx - 1, ly) ||
        !inFootprint(lx + 1, ly) ||
        !inFootprint(lx, ly - 1) ||
        !inFootprint(lx, ly + 1);
      const southDoor =
        kind === 'church'
          ? Math.abs(lx - center) <= 1 && ly === height - 2
          : lx === center && !inFootprint(lx, ly + 1);
      const wear = siteRoll(site.id, lx, ly);
      const cornerTower =
        kind === 'fort' && (lx < 3 || lx >= width - 3) && (ly < 3 || ly >= height - 3);
      const templeColumn =
        kind === 'ancientTemple' && (lx === 2 || lx === width - 3) && ly % 3 === 2;
      const floor = kind === 'wizardTower' ? 'arcane' : 'stone';
      if (
        (edge &&
          !southDoor &&
          (kind === 'wizardTower' || wear >= (style === 'chapel' ? 18 : 32))) ||
        (cornerTower && wear >= 45)
      ) {
        context.canvas.set(x, y, '#');
        continue;
      }
      let variant: RuinProp | null = edge && !southDoor ? 'rubble' : null;
      if (kind === 'church') {
        if (ly === 2 && lx === center) variant = 'altar';
        else if (
          ly >= (style === 'chapel' ? 5 : 8) &&
          ly < height - 3 &&
          ly % 2 === 1 &&
          Math.abs(lx - center) === 2
        )
          variant = 'brokenPew';
        else if (style === 'desecrated' && ly === 6 && lx === center) variant = 'rune';
        else if (style === 'desecrated' && ly === 3 && Math.abs(lx - center) === 1)
          variant = 'candle';
        else if (edge && !southDoor && wear < 14) variant = 'stainedGlass';
      } else if (kind === 'wizardTower') {
        if (lx === center && ly === Math.floor(height / 2)) variant = 'rune';
        else if (ly === 3 && Math.abs(lx - center) === 2) variant = 'crystal';
        else if (ly === 5 && Math.abs(lx - center) === 3) variant = 'bookshelf';
        else if (ly === 7 && Math.abs(lx - center) === 2) variant = 'brazier';
        else if (lx === center + 1 && ly === 2) variant = 'potion';
      } else if (!edge) {
        if (templeColumn) variant = 'brokenPillar';
        else if (kind === 'ancientTemple' && lx === center && ly === 2) variant = 'altar';
        else if (kind === 'fort' && lx === center && ly === 3) variant = 'crate';
        else if (wear < 9) variant = kind === 'ancientTemple' ? 'brokenPillar' : 'brokenBeam';
        else if (wear < 17) variant = 'ivy';
        else if (wear < 24) variant = 'crackedFloor';
      }
      decorations[key] = { variant, floor };
    }
    context.ruins = [site];
    context.ruinDecorations = decorations;
    context.protectedCells = mergeProtectedCells(
      context.protectedCells,
      new Set(cells.map(vectorKey)),
    );
    return true;
  }
  return false;
}

// Authored footprint arrays are immutable after generation. Demolition changes
// the site's condition, not its cell list; a rehydrated room gets a fresh key.
const ruinFootprintCells = new WeakMap<RuinSite['cells'], Set<string>>();
function footprintContains(site: RuinSite, key: string): boolean {
  let cells = ruinFootprintCells.get(site.cells);
  if (!cells) {
    cells = new Set(site.cells.map(vectorKey));
    ruinFootprintCells.set(site.cells, cells);
  }
  return cells.has(key);
}

/** Generated lots are not player structures and must never enter the construction overlay. */
export function ruinSiteAt(room: RoomSnapshot, x: number, y: number): RuinSite | undefined {
  if (!room.ruins?.length) return undefined;
  const key = vectorKey({ x, y });
  return room.ruins.find(
    (site) =>
      site.condition !== 'cleared' &&
      x >= site.bounds.left &&
      x < site.bounds.left + site.bounds.width &&
      y >= site.bounds.top &&
      y < site.bounds.top + site.bounds.height &&
      footprintContains(site, key),
  );
}

export function ruinSiteLabel(site: RuinSite): string {
  const names: Record<StandaloneRuinKind, string> = {
    house: 'Ruined house',
    fort: 'Ruined fort',
    ancientTemple: 'Ancient temple',
    church: 'Ruined church',
    wizardTower: 'Wizard tower',
  };
  if (site.kind !== 'townBuilding' && site.kind !== 'townOutdoorFeature') return names[site.kind];
  return (
    'Abandoned ' + (site.originalKind ?? 'lot').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
  );
}

/**
 * Clear only the owned generated footprint. Reciprocal ladders, water, entrances,
 * shared lots and subsequent player overlays retain their independent authority.
 * The caller must authorize demolition and check hostiles first.
 */
export function clearRuinSite(room: RoomSnapshot, siteId: string): boolean {
  const site = room.ruins?.find((entry) => entry.id === siteId && entry.condition !== 'cleared');
  if (!site || (site.kind === 'church' && site.condition === 'intact')) return false;
  const otherCells = new Set(
    (room.ruins ?? [])
      .filter((entry) => entry.id !== siteId && entry.condition !== 'cleared')
      .flatMap((entry) => entry.cells.map(vectorKey)),
  );
  const decorations = { ...room.ruinDecorations };
  const rows = room.layout.map((row) => [...row]);
  if (site.kind === 'wizardTower' && room.wizardTower?.floor === 1) {
    const owned =
      room.layerEntrances?.filter((entry) => entry.layerId === wizardTowerLayerId(room.id, 2)) ??
      [];
    for (const entrance of owned) {
      if (rows[entrance.y]?.[entrance.x] === LAYER_ENTRANCE_TILE)
        rows[entrance.y]![entrance.x] = '.';
    }
    room.layerEntrances = room.layerEntrances?.filter(
      (entry) => !owned.some((door) => door.id === entry.id),
    );
    room.wizardTower = undefined;
  }
  for (const { x, y } of site.cells) {
    const key = vectorKey({ x, y });
    if (otherCells.has(key)) continue;
    const tile = rows[y]?.[x];
    if (tile !== '#' && tile !== '.') continue;
    // A later system can own a cell even if its base glyph is ordinary floor.
    if (
      room.portals.some((p) => p.x === x && p.y === y) ||
      room.layerEntrances?.some((p) => p.x === x && p.y === y) ||
      room.caveEntrances?.some((p) => p.x === x && p.y === y)
    )
      continue;
    rows[y]![x] = '.';
    delete decorations[key];
  }
  room.layout = rows.map((row) => row.join(''));
  room.ruinDecorations = decorations;
  room.ruins = room.ruins?.map((entry) =>
    entry.id === siteId ? { ...entry, condition: 'cleared' } : entry,
  );
  return true;
}

/** A tower is a chain of existing interior layers, never a claim on a sky room. */
export function wizardTowerLayerId(rootRoomId: string, floor: 2 | 3): string {
  return `layer:ruinInterior:${rootRoomId}:wizard-tower:${floor}`;
}

function wizardTowerStairs(
  parentRoomId: string,
  rootRoomId: string,
  floor: 2 | 3,
  x: number,
  y: number,
): LayerEntrance {
  const layerId = wizardTowerLayerId(rootRoomId, floor);
  return {
    id: layerId + ':stairs',
    layerId,
    parentRoomId,
    x,
    y,
    kind: 'ruinInterior',
    templateId: floor === 2 ? 'wizardTowerServants' : 'wizardTowerSanctum',
    label: floor === 2 ? 'Stairs to the servants’ floor' : 'Stairs to the wizard’s sanctum',
    displayName: floor === 2 ? 'Wizard Tower — Floor 2' : 'Wizard Tower — Floor 3',
    doorLabel: 'Ascend stairs',
    publicAccess: true,
    discovered: true,
    returnPosition: { x, y: y + 1 },
    tile: LAYER_ENTRANCE_TILE,
  };
}

export function attachWizardTowerEntrance(room: RoomSnapshot): void {
  const site = room.ruins?.find(
    (entry) => entry.kind === 'wizardTower' && entry.condition === 'intact',
  );
  if (!site || room.wizardTower) return;
  const x = site.bounds.left + Math.floor(site.bounds.width / 2);
  const y = site.bounds.top + 2;
  if (room.layout[y]?.[x] !== '.' || room.layout[y + 1]?.[x] !== '.') return;
  const entrance = wizardTowerStairs(room.id, room.id, 2, x, y);
  room.layout[y] = room.layout[y]!.slice(0, x) + LAYER_ENTRANCE_TILE + room.layout[y]!.slice(x + 1);
  room.layerEntrances = [...(room.layerEntrances ?? []), entrance];
  if (room.ruinDecorations) {
    const decorations = { ...room.ruinDecorations };
    delete decorations[vectorKey({ x, y })];
    room.ruinDecorations = decorations;
  }
  room.wizardTower = { siteId: site.id, rootRoomId: room.id, floor: 1 };
}

export function wizardTowerFloorDoorTiles(grid: GridConfig) {
  const x = Math.floor(grid.cols / 2);
  const y = grid.rows - 4;
  return { spawn: { x, y: y - 1 }, exit: { x, y } };
}

/** Geometry is local to the registered layer and contains no safe-town glyphs. */
export function createWizardTowerFloor(
  instance: LayerInstance,
  parent: RoomSnapshot,
  grid: GridConfig,
): RoomSnapshot {
  if (!parent.wizardTower) throw new Error('Wizard tower floor requires its registered parent.');
  const { siteId, rootRoomId } = parent.wizardTower;
  const floor = instance.templateId === 'wizardTowerServants' ? 2 : 3;
  const cx = Math.floor(grid.cols / 2);
  const cy = Math.floor(grid.rows / 2);
  const rows = Array.from({ length: grid.rows }, () => Array<string>(grid.cols).fill('#'));
  const decorations: NonNullable<RoomSnapshot['ruinDecorations']> = {};
  for (let y = 3; y <= grid.rows - 4; y += 1) {
    for (let x = 5; x < grid.cols - 5; x += 1) {
      rows[y]![x] = '.';
      decorations[vectorKey({ x, y })] = { variant: null, floor: floor === 3 ? 'arcane' : 'stone' };
    }
  }
  const decorate = (x: number, y: number, variant: RuinProp) => {
    if (rows[y]?.[x] === '.')
      decorations[vectorKey({ x, y })] = { variant, floor: floor === 3 ? 'arcane' : 'stone' };
  };
  const entrances: LayerEntrance[] = [];
  const captives: NonNullable<RoomSnapshot['wizardTowerCaptives']> = [];
  if (floor === 2) {
    // Two cell bays flank a broad, unobstructed route to the upstairs door.
    for (const side of [-1, 1]) {
      const outerX = cx + side * 8;
      const innerX = cx + side * 5;
      for (let y = 6; y <= 15; y += 1) {
        if (rows[y]?.[innerX] === '.') rows[y]![innerX] = y === 10 ? 'x' : '#';
        if (rows[y]?.[outerX] === '.') rows[y]![outerX] = '#';
      }
      for (const y of [6, 15]) {
        for (let x = Math.min(outerX, innerX); x <= Math.max(outerX, innerX); x += 1) {
          if (rows[y]?.[x] === '.') rows[y]![x] = '#';
        }
      }
      const x = cx + side * 7;
      decorate(x, 8, 'crate');
      decorate(x, 13, 'candle');
      captives.push({
        id: `${siteId}:captive:${side}`,
        name: side === -1 ? 'Mara the Captive' : 'Edwin the Captive',
        x,
        y: 11,
        portraitId: 'sage-2',
      });
    }
    const stairs = wizardTowerStairs(instance.id, rootRoomId, 3, cx, 4);
    rows[stairs.y]![stairs.x] = LAYER_ENTRANCE_TILE;
    entrances.push(stairs);
    delete decorations[vectorKey(stairs)];
  } else {
    for (const side of [-1, 1]) {
      for (let y = 5; y <= 9; y += 2) decorate(cx + side * 6, y, 'bookshelf');
      decorate(cx + side * 4, cy, 'crystal');
      decorate(cx + side * 4, cy + 3, 'brazier');
      decorate(cx + side * 2, 6, 'potion');
    }
    decorate(cx, cy, 'rune');
    decorate(cx, 5, 'altar');
  }
  rows[instance.exit.y]![instance.exit.x] = LAYER_EXIT_TILE;
  delete decorations[vectorKey(instance.exit)];
  return {
    id: instance.id,
    layout: rows.map((row) => row.join('')),
    portals: [],
    layer: instance,
    layerEntrances: entrances,
    biomeId: parent.biomeId,
    biomeTitle: instance.displayName ?? 'Wizard Tower',
    backgroundColor: floor === 3 ? 0x2c2637 : 0x34302a,
    wallColor: floor === 3 ? 0x554364 : 0x5a5147,
    wallOutlineColor: 0x29252d,
    ruinDecorations: decorations,
    wizardTower: { siteId, rootRoomId, floor },
    wizardTowerCaptives: captives.length ? captives : undefined,
  };
}

/** Authored caches use the ordinary treasure lifecycle; no separate reward inventory. */
export function findRuinTreasure(room: RoomSnapshot): { x: number; y: number } | undefined {
  const sites = (room.ruins ?? []).filter(
    (site) =>
      site.condition === 'ruined' &&
      hashChance(
        hashString(site.id + ':cache:v1'),
        site.kind === 'fort' || site.kind === 'ancientTemple'
          ? 75
          : site.kind === 'townBuilding' || site.kind === 'townOutdoorFeature'
            ? 15
            : 35,
      ),
  );
  if (!sites.length) return undefined;
  const reserved = new Set(
    [...room.portals, ...(room.layerEntrances ?? []), ...(room.caveEntrances ?? [])].map(vectorKey),
  );
  for (const item of [room.apple, room.treasure, room.powerup]) {
    if (item) reserved.add(vectorKey(item));
  }
  for (const site of sites) {
    const candidates = site.cells.filter(({ x, y }) => {
      const key = vectorKey({ x, y });
      return (
        room.layout[y]?.[x] === '.' && !room.ruinDecorations?.[key]?.variant && !reserved.has(key)
      );
    });
    if (candidates.length) {
      const point = candidates[hashString(site.id + ':cache-position') % candidates.length]!;
      return { ...point };
    }
  }
  return undefined;
}
