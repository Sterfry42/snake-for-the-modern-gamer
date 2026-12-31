import type { ActorVisualIdentity } from '../actors/actorVisualIdentity.js';
import type { GridConfig } from '../config/gameConfig.js';
import { hslToHex } from '../config/palette.js';
import type { RoamingSnakeConfig } from '../config/roamingSnakeConfig.js';
import {
  CARDINAL_DIRECTIONS,
  manhattanDistance,
  stableStringHashPositive,
  vectorKey,
  type Vector2Like,
} from '../core/math.js';
import { findActorGridPath } from '../actors/actorNavigation.js';
import { encounterSightRadius, trackActorTarget } from '../actors/actorPerception.js';
import { parseCoordinateRoomId } from '../world/roomAddress.js';
import type { RandomGenerator } from '../core/rng.js';
import { colorToCss } from '../ui/colorUtils.js';
import type { RoomSnapshot } from '../world/types.js';
import { getBiomeDefinition, getBiomeEnemySpawnChance } from '../world/biomes.js';
import type { ResolvedAtmosphereView } from '../world/atmosphereTypes.js';
import { isSolidTile } from '../world/tiles.js';
import {
  normalizedAim,
  projectileCell,
  resolveProjectileRoomCell,
  traceProjectileCells,
} from './projectileGeometry.js';
import {
  firearmDirections,
  firearmFlight,
  getAdvancedFirearm,
  npcFirearmHeading,
  type FirearmDefinition,
} from './firearmCatalog.js';

export interface EnemyInstance {
  id: string;
  actorId?: string;
  visualIdentity?: ActorVisualIdentity;
  /** Player-relative presentation only; Actor remains the disposition authority. */
  hostileToPlayer?: boolean;
  /** Render and interact through the Actor presentation, not a second Enemy sprite. */
  presentAsActor?: boolean;
  roomId: string;
  position: Vector2Like;
  body?: Vector2Like[];
  score?: number;
  fireCooldown: number;
  moveCooldown: number;
  aimDirection: Vector2Like;
  flashTicks: number;
  chillTicks?: number;
  arcaneRole?: 'wizard' | 'ordinary';
  carriedPotion?: 'potion-shield' | 'potion-speed-boost' | null;
  arcaneTome?: boolean;
  arcaneAction?: {
    kind: 'firebolt' | 'drink';
    ticks: number;
    direction?: Vector2Like;
    actorShot?: BulletInstance['actorShot'];
  };
  firearmId?: string | null;
  firearmAction?: {
    direction: Vector2Like;
    ticks: number;
    duration: number;
    actorShot?: BulletInstance['actorShot'];
  };
  potionTicks?: number;
  potionEffect?: 'shield' | 'speed';
  lastKnownPlayerPosition?: Vector2Like;
  name?: string;
  currentHearts?: number;
  maxHearts?: number;
  encounterKind?:
    | 'enemy'
    | 'duelist'
    | 'npc-hostile'
    | 'shark'
    | 'goblin'
    | 'rival-snake'
    | 'roaming-snake'
    | 'baby'
    | 'rat';
  _colorHex?: string;
}

export interface BulletInstance {
  id: string;
  roomId: string;
  position: Vector2Like;
  direction: Vector2Like;
  owner: 'enemy' | 'player';
  ownerPlayerId?: string;
  /** Faction fire has its own authority and never awards player damage credit. */
  actorShot?: { sourceActorId: string; targetActorId?: string };
  magic?: 'firebolt';
  flight?: {
    speed: number;
    remaining: number;
    damage: number;
    blastRadius?: number;
    visual?: FirearmDefinition['visual'];
    piercing?: boolean;
    lob?: boolean;
    fuseTicks?: number;
    hitIds?: string[];
  };
  style?: 'enemy' | 'npc-hostile' | 'duelist' | 'freak-joey' | 'goblin' | 'player';
}

/** Ordinary wilderness enemies and explicitly identified hostile bandits share behavior. */
function isBanditEnemy(enemy: EnemyInstance): boolean {
  return (
    (enemy.encounterKind === 'enemy' && (!enemy.name || /bandit|raider/i.test(enemy.name))) ||
    (enemy.encounterKind === 'npc-hostile' && /bandit|raider/i.test(enemy.id + (enemy.name ?? '')))
  );
}

/** Stable loadouts do not reroll on room entry or save restore. */
export function withBanditArcana(enemy: EnemyInstance): EnemyInstance {
  if (enemy.arcaneRole || !isBanditEnemy(enemy)) return enemy;
  const key = enemy.actorId ?? enemy.id;
  const wizard = stableStringHashPositive(key + ':wizard') % 100 < 8;
  const potion = stableStringHashPositive(key + ':potion') % 100 < 13;
  return {
    ...enemy,
    arcaneRole: wizard ? 'wizard' : 'ordinary',
    arcaneTome: wizard && stableStringHashPositive(key + ':tome') % 100 < 60,
    carriedPotion: potion
      ? stableStringHashPositive(key + ':kind') % 2
        ? 'potion-shield'
        : 'potion-speed-boost'
      : null,
  };
}

/** Stable, deliberately uncommon weapons. Wizards keep their existing spell attacks. */
export function getBanditFirearm(enemy: EnemyInstance): FirearmDefinition | undefined {
  if (!isBanditEnemy(enemy) || withBanditArcana(enemy).arcaneRole === 'wizard') return undefined;
  if (enemy.firearmId !== undefined) return getAdvancedFirearm(enemy.firearmId);
  const roll = stableStringHashPositive((enemy.actorId ?? enemy.id) + ':firearm') % 100;
  return getAdvancedFirearm(roll < 12 ? 'weapon-shotgun' : roll < 16 ? 'weapon-sniper' : undefined);
}

export interface DuelBossDisplay {
  id: string;
  name: string;
  health: number;
  maxHealth: number;
  roomId: string;
  body: Vector2Like[];
  kind?: 'freak-dennis' | 'freaker-dennis' | 'freak-you' | 'revenant' | 'angel';
  rainbowPalette?: boolean;
  headCenter?: Vector2Like;
  direction?: Vector2Like;
}

interface EnemyStepParams {
  farm?: import('../farming/farmInteractions.js').FarmInteractions;
  getRoom(roomId: string): RoomSnapshot;
  snake: readonly Vector2Like[];
  currentRoomId: string;
  snakeDirection: Vector2Like;
  currentPlayerId?: string;
  factionHandledEnemyIds?: ReadonlySet<string>;
  otherPlayers?: readonly { id: string; roomId: string; body: readonly Vector2Like[] }[];
  onOtherPlayerBulletHit?: (
    playerId: string,
    style: BulletInstance['style'],
    amount: number,
  ) => void;
  onPlayerProjectileContact?: (
    bullet: BulletInstance,
    position: Vector2Like,
    hitIds?: Set<string>,
  ) => boolean;
  onActorProjectileContact?: (
    bullet: BulletInstance,
    position: Vector2Like,
    hitIds?: Set<string>,
  ) => boolean;
  onProjectileBlast?: (bullet: BulletInstance, position: Vector2Like) => void;
  onPlayerProjectileDefeat?: (
    enemy: EnemyInstance,
    ownerPlayerId?: string,
    bullet?: BulletInstance,
  ) => void;
  onPlayerProjectileWound?: (enemy: EnemyInstance) => void;
  isProjectileBlocked?: (room: RoomSnapshot, position: Vector2Like) => boolean;
  getCachedProjectileRoom?: (roomId: string) => RoomSnapshot | undefined;
}

interface EnemyStepResult {
  bulletHits: number;
  bulletDamage?: number;
  meleeHits?: number;
  hitStyle?: BulletInstance['style'];
  defeatedEnemies?: EnemyInstance[];
}

function localToGlobal(roomId: string, position: Vector2Like, grid: GridConfig): Vector2Like {
  if (!parseCoordinateRoomId(roomId)) {
    return { ...position };
  }
  const [roomX, roomY] = roomId.split(',').map(Number);
  return {
    x: roomX * grid.cols + position.x,
    y: roomY * grid.rows + position.y,
  };
}

function globalToLocal(roomId: string, position: Vector2Like, grid: GridConfig): Vector2Like {
  if (!parseCoordinateRoomId(roomId)) {
    return { ...position };
  }
  const [roomX, roomY] = roomId.split(',').map(Number);
  return {
    x: position.x - roomX * grid.cols,
    y: position.y - roomY * grid.rows,
  };
}

export function canEatEnemyKind(kind: EnemyInstance['encounterKind']): boolean {
  return (
    kind === 'enemy' ||
    kind === 'npc-hostile' ||
    kind === 'goblin' ||
    kind === 'duelist' ||
    kind === 'rival-snake'
  );
}

function canHumanoidSlash(kind: EnemyInstance['encounterKind']): boolean {
  return kind === 'enemy' || kind === 'npc-hostile' || kind === 'goblin' || kind === 'duelist';
}

export class EnemyManager {
  private farm: import('../farming/farmInteractions.js').FarmInteractions | undefined;
  private readonly enemies = new Map<string, EnemyInstance[]>();
  private readonly bullets = new Map<string, BulletInstance[]>();
  private idCounter = 0;

  private roamingSnakeConfig: RoamingSnakeConfig | null = null;

  constructor(
    private readonly grid: GridConfig,
    private readonly rng: RandomGenerator,
  ) {}

  setRoamingSnakeConfig(config: RoamingSnakeConfig): void {
    this.roamingSnakeConfig = config;
  }

  getRoamingSnakes(): readonly EnemyInstance[] {
    const roamers: EnemyInstance[] = [];
    for (const enemies of this.enemies.values()) {
      roamers.push(...enemies.filter((enemy) => enemy.encounterKind === 'roaming-snake'));
    }
    return roamers;
  }

  clearAll(): void {
    this.enemies.clear();
    this.bullets.clear();
    this.idCounter = 0;
  }

  ensureEnemy(
    roomId: string,
    room: RoomSnapshot,
    occupied: readonly Vector2Like[],
    atmosphere?: ResolvedAtmosphereView,
  ): void {
    if (roomId === '0,-1,0') {
      return;
    }
    if (this.ensureRuinOccupants(roomId, room, occupied)) return;
    if (room.village || room.town || room.townPerimeter) {
      return;
    }
    if ((this.enemies.get(roomId)?.length ?? 0) > 0) {
      return;
    }
    if (room.biomeId === 'sunken-ocean') {
      this.ensureShark(roomId, room, occupied);
      return;
    }
    const occupiedLocals = this.toLocalOccupied(roomId, occupied);
    if (this.rng() < 0.1 && this.spawnRivalSnake(roomId, room, occupiedLocals)) {
      return;
    }

    if (this.roamingSnakeConfig) {
      this.ensureRoamingSnakes(roomId, room, occupied, this.roamingSnakeConfig, this.rng);
      if (this.getEnemiesInRoom(roomId).length > 0) return;
    }

    const biome = getBiomeDefinition(room.biomeId);
    if (
      this.rng() >
      getBiomeEnemySpawnChance(biome) * (atmosphere?.gameplay.enemySpawnChanceScalar ?? 1)
    ) {
      return;
    }

    const candidates = this.collectDryEnemyCandidates(room, occupiedLocals);

    if (candidates.length === 0) {
      return;
    }

    const position = candidates[Math.floor(this.rng() * candidates.length)];
    const id = `enemy-${this.idCounter++}`;
    const enemy: EnemyInstance = {
      id,
      actorId: `enemy:${roomId}:${id}`,
      roomId,
      position,
      fireCooldown: Math.max(
        4,
        Math.round(
          (8 + biome.enemyFireBias + Math.floor(this.rng() * 5)) *
            (atmosphere?.gameplay.enemyFireCooldownScalar ?? 1),
        ),
      ),
      moveCooldown: Math.max(
        2,
        Math.round(
          (4 + biome.enemyMoveBias + Math.floor(this.rng() * 4)) *
            (atmosphere?.gameplay.enemyMoveCooldownScalar ?? 1),
        ),
      ),
      aimDirection: { x: 0, y: 1 },
      flashTicks: 0,
      currentHearts: 1,
      maxHearts: 1,
      encounterKind: 'enemy',
    };
    this.enemies.set(roomId, [enemy]);
  }

  /** Authored ruin encounters use the same combat and Actor identity paths as bandits. */
  ensureRuinOccupants(
    roomId: string,
    room: RoomSnapshot,
    occupied: readonly Vector2Like[],
  ): boolean {
    const tower = room.ruins?.find(
      (site) => site.kind === 'wizardTower' && site.condition !== 'cleared',
    );
    const town = room.ruinedTown;
    const towerFight = room.wizardTower?.floor === 3 || (!!tower && !room.wizardTower);
    if (!tower && !town && !room.wizardTower) return false;
    if (room.ruinEncounterInitialized) return true;
    if (room.wizardTower?.defeated) {
      room.ruinEncounterInitialized = true;
      return true;
    }
    const occupiedByBandits =
      town?.role === 'inside' &&
      town.occupation === 'bandits' &&
      (town.district === 'townCenter' || stableStringHashPositive(roomId + town.id) % 100 < 45);
    if (!towerFight && !occupiedByBandits) {
      room.ruinEncounterInitialized = true;
      return true;
    }
    const existing = this.enemies.get(roomId) ?? [];
    const prefix = `ruin-${towerFight ? 'wizard' : 'bandit'}:${roomId}:`;
    // A restored enemy snapshot may precede the room's initialization marker.
    // Do not introduce duplicate enemy/Actor identities in that case.
    if (existing.some((enemy) => enemy.id.startsWith(prefix))) {
      room.ruinEncounterInitialized = true;
      return true;
    }
    const occupiedLocals = this.toLocalOccupied(roomId, occupied);
    const candidates = this.collectDryEnemyCandidates(room, [
      ...occupiedLocals,
      ...existing.flatMap((enemy) => (enemy.body?.length ? enemy.body : [enemy.position])),
    ]).filter(({ x, y }) => {
      if (x < 4 || y < 4 || x >= this.grid.cols - 4 || y >= this.grid.rows - 4) return false;
      if (!towerFight) return room.ruinDecorations?.[`${x},${y}`]?.floor === 'road';
      if (!tower)
        return room.ruinDecorations?.[`${x},${y}`]?.floor === 'arcane' && y < this.grid.rows - 7;
      return (
        x > tower.bounds.left + 1 &&
        y > tower.bounds.top + 1 &&
        x < tower.bounds.left + tower.bounds.width - 2 &&
        y < tower.bounds.top + tower.bounds.height - 2
      );
    });
    if (!candidates.length) return true;
    const key = tower?.id ?? town?.id ?? roomId;
    const center = tower
      ? {
          x: tower.bounds.left + Math.floor(tower.bounds.width / 2),
          y: tower.bounds.top + Math.floor(tower.bounds.height / 2),
        }
      : { x: Math.floor(this.grid.cols / 2), y: Math.floor(this.grid.rows / 2) };
    const ranked = candidates
      .map((position) => ({
        position,
        score: towerFight
          ? manhattanDistance(position, center)
          : stableStringHashPositive(`${key}:${position.x},${position.y}`),
      }))
      .sort((a, b) => a.score - b.score);
    const count = towerFight ? 1 : Math.min(2, ranked.length);
    for (let index = 0; index < count; index += 1) {
      const id = prefix + index;
      const hearts = towerFight ? 5 : 2;
      existing.push({
        id,
        actorId: `enemy:${roomId}:${id}`,
        roomId,
        position: ranked[index]!.position,
        fireCooldown: 5,
        moveCooldown: 3,
        aimDirection: { x: 0, y: 1 },
        flashTicks: 0,
        encounterKind: 'enemy',
        name: towerFight ? 'Evil Wizard' : 'Bandit',
        currentHearts: hearts,
        maxHearts: hearts,
        ...(towerFight
          ? {
              arcaneRole: 'wizard' as const,
              arcaneTome: true,
              carriedPotion: 'potion-shield' as const,
            }
          : {}),
      });
    }
    this.enemies.set(roomId, existing);
    room.ruinEncounterInitialized = true;
    return true;
  }

  spawnRivalSnake(
    roomId: string,
    room: RoomSnapshot,
    occupied: readonly Vector2Like[],
  ): EnemyInstance | null {
    const candidates = this.collectRivalSnakeCandidates(room, occupied);
    if (candidates.length === 0) {
      return null;
    }

    const head = candidates[Math.floor(this.rng() * candidates.length)];
    const body = [{ ...head }, { x: head.x - 1, y: head.y }, { x: head.x - 2, y: head.y }];
    const id = `rival-snake-${this.idCounter++}`;
    const rival: EnemyInstance = {
      id,
      actorId: `enemy:${roomId}:${id}`,
      roomId,
      position: { ...head },
      body,
      score: 0,
      fireCooldown: 999,
      moveCooldown: 0,
      aimDirection: { x: 1, y: 0 },
      flashTicks: 0,
      name: 'Rival Snake',
      currentHearts: 1,
      maxHearts: 1,
      encounterKind: 'rival-snake',
    };
    const current = this.enemies.get(roomId) ?? [];
    current.push(rival);
    this.enemies.set(roomId, current);
    return rival;
  }

  private collectDryEnemyCandidates(
    room: RoomSnapshot,
    occupiedLocals: readonly Vector2Like[],
  ): Vector2Like[] {
    const candidates: Vector2Like[] = [];
    const occupiedKeys = new Set(occupiedLocals.map(vectorKey));
    for (let y = 0; y < this.grid.rows; y++) {
      for (let x = 0; x < this.grid.cols; x++) {
        if (!this.isDryEnemyTile(room.layout[y]?.[x])) continue;
        if (room.apple && room.apple.x === x && room.apple.y === y) continue;
        if (room.treasure && room.treasure.x === x && room.treasure.y === y) continue;
        if (room.powerup && room.powerup.x === x && room.powerup.y === y) continue;
        if (room.questGiver && room.questGiver.x === x && room.questGiver.y === y) continue;
        if (occupiedKeys.has(vectorKey({ x, y }))) continue;
        candidates.push({ x, y });
      }
    }
    return candidates;
  }

  private collectRivalSnakeCandidates(
    room: RoomSnapshot,
    occupiedLocals: readonly Vector2Like[],
  ): Vector2Like[] {
    return this.collectDryEnemyCandidates(room, occupiedLocals).filter((head) =>
      [head, { x: head.x - 1, y: head.y }, { x: head.x - 2, y: head.y }].every(
        (segment) =>
          segment.x >= 0 &&
          this.isDryEnemyTile(room.layout[segment.y]?.[segment.x]) &&
          !occupiedLocals.some((occupied) => occupied.x === segment.x && occupied.y === segment.y),
      ),
    );
  }

  ensureCaveEnemies(
    roomId: string,
    room: RoomSnapshot,
    occupied: readonly Vector2Like[],
    count: number,
  ): void {
    if ((this.enemies.get(roomId)?.length ?? 0) > 0) {
      return;
    }
    const occupiedLocals = this.toLocalOccupied(roomId, occupied);
    const candidates: Vector2Like[] = [];
    for (let y = 0; y < this.grid.rows; y += 1) {
      for (let x = 0; x < this.grid.cols; x += 1) {
        if (!this.isDryEnemyTile(room.layout[y]?.[x])) continue;
        if (room.apple && room.apple.x === x && room.apple.y === y) continue;
        if (room.treasure && room.treasure.x === x && room.treasure.y === y) continue;
        if (
          occupiedLocals.some((segment) => Math.abs(segment.x - x) + Math.abs(segment.y - y) <= 3)
        )
          continue;
        candidates.push({ x, y });
      }
    }
    const enemies: EnemyInstance[] = [];
    for (let index = 0; index < count && candidates.length > 0; index += 1) {
      const pickIndex = Math.floor(this.rng() * candidates.length);
      const [position] = candidates.splice(pickIndex, 1);
      if (!position) continue;
      const id = `cave-enemy-${this.idCounter++}`;
      enemies.push({
        id,
        actorId: `enemy:${roomId}:${id}`,
        roomId,
        position,
        fireCooldown: 7 + Math.floor(this.rng() * 5),
        moveCooldown: 3 + Math.floor(this.rng() * 4),
        aimDirection: { x: 0, y: 1 },
        flashTicks: 0,
        name: 'Cave Monster',
        currentHearts: 1,
        maxHearts: 1,
        encounterKind: 'enemy',
      });
    }
    if (enemies.length > 0) {
      this.enemies.set(roomId, enemies);
    }
  }

  private ensureShark(roomId: string, room: RoomSnapshot, occupied: readonly Vector2Like[]): void {
    if (this.rng() > 0.32) {
      return;
    }
    const occupiedLocals = this.toLocalOccupied(roomId, occupied);
    const candidates: Vector2Like[] = [];
    for (let y = 0; y < this.grid.rows; y++) {
      for (let x = 0; x < this.grid.cols; x++) {
        if (room.layout[y]?.[x] !== '~') continue;
        if (room.apple && room.apple.x === x && room.apple.y === y) continue;
        if (room.treasure && room.treasure.x === x && room.treasure.y === y) continue;
        if (room.powerup && room.powerup.x === x && room.powerup.y === y) continue;
        if (room.questGiver && room.questGiver.x === x && room.questGiver.y === y) continue;
        if (occupiedLocals.some((segment) => segment.x === x && segment.y === y)) continue;
        candidates.push({ x, y });
      }
    }

    if (candidates.length === 0) {
      return;
    }

    const position = candidates[Math.floor(this.rng() * candidates.length)];
    const id = `shark-${this.idCounter++}`;
    const shark: EnemyInstance = {
      id,
      actorId: `enemy:${roomId}:${id}`,
      roomId,
      position,
      fireCooldown: 999,
      moveCooldown: 2 + Math.floor(this.rng() * 2),
      aimDirection: { x: 0, y: 1 },
      flashTicks: 0,
      name: 'Shark',
      currentHearts: 2,
      maxHearts: 2,
      encounterKind: 'shark',
    };
    this.enemies.set(roomId, [shark]);
  }

  spawnHostileNpc(
    roomId: string,
    position: Vector2Like,
    name: string,
    hearts: number,
    idSuffix?: string,
    currentHearts = hearts,
    actorId?: string,
  ): EnemyInstance {
    const id = `npc-hostile:${idSuffix ?? roomId}`;
    const existing = (this.enemies.get(roomId) ?? []).find((enemy) => enemy.id === id);
    if (existing) {
      existing.actorId = actorId ?? existing.actorId;
      existing.name = name;
      existing.currentHearts = Math.min(
        existing.currentHearts ?? currentHearts,
        Math.max(1, currentHearts),
        Math.max(1, existing.maxHearts ?? hearts),
      );
      existing.fireCooldown = Math.min(existing.fireCooldown, 3);
      existing.moveCooldown = Math.min(existing.moveCooldown, 2);
      existing.flashTicks = Math.max(existing.flashTicks, 2);
      return existing;
    }
    const maxHearts = Math.max(1, hearts);
    const hostileNpc: EnemyInstance = {
      id,
      actorId: actorId ?? `enemy:${roomId}:${id}`,
      roomId,
      position,
      fireCooldown: 3,
      moveCooldown: 2,
      aimDirection: { x: 0, y: 1 },
      flashTicks: 0,
      name,
      currentHearts: Math.min(Math.max(1, currentHearts), maxHearts),
      maxHearts,
      encounterKind: 'npc-hostile',
    };
    const current = this.enemies.get(roomId) ?? [];
    current.push(hostileNpc);
    this.enemies.set(roomId, current);
    return hostileNpc;
  }

  spawnGoblin(
    roomId: string,
    position: Vector2Like,
    name: string,
    hearts: number,
    index: number,
  ): EnemyInstance {
    const id = `goblin:${roomId}:${index}`;
    const existing = (this.enemies.get(roomId) ?? []).find((enemy) => enemy.id === id);
    if (existing) {
      return existing;
    }
    const goblin: EnemyInstance = {
      id,
      actorId: `enemy:${roomId}:${id}`,
      roomId,
      position,
      fireCooldown: 6,
      moveCooldown: 2,
      aimDirection: { x: 0, y: 1 },
      flashTicks: 0,
      name,
      currentHearts: hearts,
      maxHearts: hearts,
      encounterKind: 'goblin',
    };
    const current = this.enemies.get(roomId) ?? [];
    current.push(goblin);
    this.enemies.set(roomId, current);
    return goblin;
  }

  spawnDuelist(
    roomId: string,
    room: RoomSnapshot,
    occupied: readonly Vector2Like[],
    options: { id: string; name: string; hearts: number },
  ): EnemyInstance | null {
    const existing = (this.enemies.get(roomId) ?? []).find((enemy) => enemy.id === options.id);
    if (existing) {
      return existing;
    }

    const candidates: Vector2Like[] = [];
    for (let y = 0; y < this.grid.rows; y++) {
      for (let x = 0; x < this.grid.cols; x++) {
        if (!this.isDryEnemyTile(room.layout[y]?.[x])) continue;
        if (room.apple && room.apple.x === x && room.apple.y === y) continue;
        if (room.treasure && room.treasure.x === x && room.treasure.y === y) continue;
        if (room.powerup && room.powerup.x === x && room.powerup.y === y) continue;
        if (room.questGiver && room.questGiver.x === x && room.questGiver.y === y) continue;
        if (occupied.some((segment) => segment.x === x && segment.y === y)) continue;
        candidates.push({ x, y });
      }
    }
    if (candidates.length === 0) {
      return null;
    }

    const position = candidates[Math.floor(this.rng() * candidates.length)];
    const duelist: EnemyInstance = {
      id: options.id,
      actorId: `enemy:${roomId}:${options.id}`,
      roomId,
      position,
      fireCooldown: 6,
      moveCooldown: 2,
      aimDirection: { x: -1, y: 0 },
      flashTicks: 0,
      name: options.name,
      currentHearts: options.hearts,
      maxHearts: options.hearts,
      encounterKind: 'duelist',
    };
    const current = this.enemies.get(roomId) ?? [];
    current.push(duelist);
    this.enemies.set(roomId, current);
    return duelist;
  }

  spawnFreakJoey(
    roomId: string,
    room: RoomSnapshot,
    occupied: readonly Vector2Like[],
  ): EnemyInstance | null {
    return this.spawnDuelist(roomId, room, occupied, {
      id: 'freak-joey',
      name: 'Freak Joey',
      hearts: 15,
    });
  }

  ensureRoamingSnakes(
    roomId: string,
    room: RoomSnapshot,
    occupied: readonly Vector2Like[],
    config: RoamingSnakeConfig,
    rng: RandomGenerator,
  ): void {
    if (roomId === '0,-1,0') return;
    if (room.village || room.town || room.townPerimeter) return;

    const existingRoamers = (this.enemies.get(roomId) ?? []).filter(
      (e) => e.encounterKind === 'roaming-snake',
    );
    if (existingRoamers.length >= config.maxPerRoom) return;

    if (rng() > config.spawnChance) return;

    const occupiedLocals = this.toLocalOccupied(roomId, occupied);
    const candidates: Vector2Like[] = [];

    for (let y = 0; y < this.grid.rows; y++) {
      for (let x = 0; x < this.grid.cols; x++) {
        const tile = room.layout[y]?.[x];
        if (!tile || isSolidTile(tile) || tile === '%' || tile === '~') continue;
        if (room.apple && room.apple.x === x && room.apple.y === y) continue;
        if (occupiedLocals.some((seg) => seg.x === x && seg.y === y)) continue;
        candidates.push({ x, y });
      }
    }

    if (candidates.length === 0) return;

    const bodyLength =
      config.minBodyLength + Math.floor(rng() * (config.maxBodyLength - config.minBodyLength + 1));
    const open = new Set(candidates.map((candidate) => `${candidate.x},${candidate.y}`));
    for (const enemy of this.enemies.get(roomId) ?? []) {
      for (const segment of enemy.body ?? [enemy.position])
        open.delete(`${segment.x},${segment.y}`);
    }
    const validHeads = candidates.filter((candidate) =>
      Array.from({ length: bodyLength }, (_, index) =>
        open.has(`${candidate.x - index},${candidate.y}`),
      ).every(Boolean),
    );
    if (!validHeads.length) return;
    const head = validHeads[Math.floor(rng() * validHeads.length)]!;
    const body = Array.from({ length: bodyLength }, (_, index) => ({
      x: head.x - index,
      y: head.y,
    }));

    const hue = Math.floor(rng() * 360);
    const saturation = 0.65 + rng() * 0.25;
    const lightness = 0.45 + rng() * 0.15;
    const colorHex = colorToCss(hslToHex(hue, saturation, lightness));

    const id = `roaming-snake-${this.idCounter++}`;
    const roaming: EnemyInstance = {
      id,
      actorId: `enemy:${roomId}:${id}`,
      roomId,
      position: { ...head },
      body,
      currentHearts: 1,
      maxHearts: 1,
      fireCooldown: 999,
      moveCooldown: 0,
      flashTicks: 0,
      name: 'Wild Snake',
      encounterKind: 'roaming-snake',
      aimDirection: { x: 1, y: 0 },
    };
    roaming._colorHex = colorHex;

    const current = this.enemies.get(roomId) ?? [];
    current.push(roaming);
    this.enemies.set(roomId, current);
  }

  getRoamingSnakeMoveTarget(
    snake: EnemyInstance & { body: Vector2Like[] },
    roomId: string,
    room: RoomSnapshot,
    obstacleSet: ReadonlySet<string>,
    rng: RandomGenerator,
    canMove: (dir: Vector2Like) => boolean = () => true,
  ): { dir: Vector2Like; nextLocal: Vector2Like } | null {
    void roomId;
    void rng;
    const head = snake.body[0];
    const currentDir = snake.aimDirection ?? { x: 1, y: 0 };

    const preferredDirs: Vector2Like[] = [
      currentDir,
      { x: -currentDir.y, y: currentDir.x },
      { x: currentDir.y, y: -currentDir.x },
      { x: -currentDir.x, y: -currentDir.y },
    ];

    const allDirs: Vector2Like[] = [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ];

    const tried = new Set<string>();
    for (const dir of [...preferredDirs, ...allDirs]) {
      const key = `${dir.x},${dir.y}`;
      if (tried.has(key)) continue;
      tried.add(key);

      const nextLocal = { x: head.x + dir.x, y: head.y + dir.y };

      const isRoomTransition =
        nextLocal.x < 0 ||
        nextLocal.y < 0 ||
        nextLocal.x >= this.grid.cols ||
        nextLocal.y >= this.grid.rows;

      if (isRoomTransition) {
        if (!canMove(dir)) continue;
        return {
          dir,
          nextLocal: {
            x:
              nextLocal.x < 0
                ? this.grid.cols - 1
                : nextLocal.x >= this.grid.cols
                  ? 0
                  : nextLocal.x,
            y:
              nextLocal.y < 0
                ? this.grid.rows - 1
                : nextLocal.y >= this.grid.rows
                  ? 0
                  : nextLocal.y,
          },
        };
      }

      const tile = room.layout[nextLocal.y]?.[nextLocal.x];
      if (!tile || isSolidTile(tile) || tile === '%' || tile === '~') continue;
      if (obstacleSet.has(`${nextLocal.x},${nextLocal.y}`) || !canMove(dir)) continue;

      return { dir, nextLocal };
    }

    return null;
  }

  step(params: EnemyStepParams): EnemyStepResult {
    const bulletStep = this.stepBullets(params);
    const meleeStep = this.stepEnemies(params);
    return {
      bulletHits: bulletStep.bulletHits,
      bulletDamage: bulletStep.bulletDamage,
      meleeHits: meleeStep.meleeHits,
      hitStyle: bulletStep.hitStyle ?? meleeStep.hitStyle,
      defeatedEnemies: bulletStep.defeatedEnemies,
    };
  }

  stepBullets(params: EnemyStepParams): EnemyStepResult {
    const { getRoom, snake, currentRoomId } = params;
    let bulletHits = 0;
    let bulletDamage = 0;
    let hitStyle: BulletInstance['style'] | undefined;
    const defeatedEnemies: EnemyInstance[] = [];

    const pending = [...this.bullets.entries()];
    this.bullets.clear();
    for (const [originRoomId, bullets] of pending) {
      const originRoom = getRoom(originRoomId);

      bulletLoop: for (const bullet of bullets) {
        const flight = bullet.flight;
        const distance = flight ? Math.min(flight.speed, flight.remaining) : 1;
        const nextPosition = {
          x: bullet.position.x + bullet.direction.x * distance,
          y: bullet.position.y + bullet.direction.y * distance,
        };
        const cells = flight ? traceProjectileCells(bullet.position, nextPosition) : [nextPosition];
        const amount = flight?.damage ?? 1;
        const hitIds = flight?.piercing ? new Set(flight.hitIds ?? []) : undefined;
        const resolveCell = (point: Vector2Like) =>
          resolveProjectileRoomCell(
            originRoomId,
            originRoom,
            point,
            this.grid,
            flight ? params.getCachedProjectileRoom : undefined,
          );
        const blast = (roomId: string, position: Vector2Like): void => {
          if (flight?.blastRadius) params.onProjectileBlast?.({ ...bullet, roomId }, position);
        };
        let lastValid = { roomId: originRoomId, cell: projectileCell(bullet.position) };
        for (const point of cells) {
          const resolved = resolveCell(point);
          if (!resolved) {
            blast(lastValid.roomId, lastValid.cell);
            continue bulletLoop;
          }
          const { roomId, room, cell } = resolved;
          if (
            !flight?.lob &&
            (room.layout[cell.y]?.[cell.x] === '#' ||
              room.layout[cell.y]?.[cell.x] === '%' ||
              (flight && params.isProjectileBlocked?.(room, cell)))
          ) {
            blast(roomId, cell);
            continue bulletLoop;
          }
          lastValid = { roomId, cell };
          if (flight?.lob) continue;
          const bulletGlobal = localToGlobal(roomId, cell, this.grid);
          const otherPlayer = params.otherPlayers?.find(
            (player) =>
              player.id !== bullet.ownerPlayerId &&
              player.roomId === roomId &&
              player.body.some(
                (segment) => segment.x === bulletGlobal.x && segment.y === bulletGlobal.y,
              ),
          );
          if (otherPlayer) {
            const key = `player:${otherPlayer.id}`;
            if (!hitIds?.has(key)) {
              hitIds?.add(key);
              if (flight?.blastRadius) blast(roomId, cell);
              else params.onOtherPlayerBulletHit?.(otherPlayer.id, bullet.style, amount);
            }
            if (!flight?.piercing) continue bulletLoop;
            continue;
          }
          if (
            (bullet.owner === 'enemy' ||
              (bullet.ownerPlayerId !== undefined &&
                bullet.ownerPlayerId !== params.currentPlayerId)) &&
            roomId === currentRoomId &&
            snake.some((segment) => segment.x === bulletGlobal.x && segment.y === bulletGlobal.y)
          ) {
            const key = `player:${params.currentPlayerId ?? 'local'}`;
            if (!hitIds?.has(key)) {
              hitIds?.add(key);
              if (flight?.blastRadius) blast(roomId, cell);
              else {
                bulletHits += 1;
                bulletDamage = Math.max(bulletDamage, amount);
                hitStyle ??= bullet.style;
              }
            }
            if (!flight?.piercing) continue bulletLoop;
            continue;
          }
          if (bullet.actorShot) {
            if (params.onActorProjectileContact?.({ ...bullet, roomId }, cell, hitIds)) {
              if (flight?.blastRadius) blast(roomId, cell);
              if (!flight?.piercing) continue bulletLoop;
            }
            continue;
          }
          if (bullet.owner === 'player') {
            const enemies = this.enemies.get(roomId) ?? [];
            const hitEnemy = enemies.find((enemy) =>
              (enemy.body?.length ? enemy.body : [enemy.position]).some(
                (part) => part.x === cell.x && part.y === cell.y,
              ),
            );
            if (hitEnemy) {
              const key = hitEnemy.actorId ? `actor:${hitEnemy.actorId}` : `enemy:${hitEnemy.id}`;
              if (hitIds?.has(key)) continue;
              hitIds?.add(key);
              if (flight?.blastRadius) blast(roomId, cell);
              else {
                const defeated = this.damageEnemyById(roomId, hitEnemy.id, amount);
                if (defeated) {
                  if (params.onPlayerProjectileDefeat)
                    params.onPlayerProjectileDefeat(defeated, bullet.ownerPlayerId, bullet);
                  else defeatedEnemies.push(defeated);
                } else {
                  params.onPlayerProjectileWound?.(hitEnemy);
                }
              }
              if (!flight?.piercing) continue bulletLoop;
              continue;
            }
            if (params.onPlayerProjectileContact?.({ ...bullet, roomId }, cell, hitIds)) {
              blast(roomId, cell);
              if (!flight?.piercing) continue bulletLoop;
            }
          }
        }
        const destination = resolveCell(projectileCell(nextPosition));
        if (!destination) {
          blast(lastValid.roomId, lastValid.cell);
          continue;
        }
        if (flight && flight.remaining <= distance) {
          blast(destination.roomId, destination.cell);
          continue;
        }
        const next: BulletInstance = {
          ...bullet,
          roomId: destination.roomId,
          position: {
            x: nextPosition.x - destination.dx * this.grid.cols,
            y: nextPosition.y - destination.dy * this.grid.rows,
          },
          ...(flight
            ? {
                flight: {
                  ...flight,
                  remaining: flight.remaining - distance,
                  hitIds: hitIds ? [...hitIds] : undefined,
                },
              }
            : {}),
        };
        const retained = this.bullets.get(next.roomId) ?? [];
        retained.push(next);
        this.bullets.set(next.roomId, retained);
      }
    }

    return { bulletHits, bulletDamage, hitStyle, defeatedEnemies };
  }

  /** Advance a committed attack or drink without consulting a new target. */
  advanceCommittedEnemyAction(enemy: EnemyInstance, room: RoomSnapshot): EnemyInstance | undefined {
    const firearmAction = enemy.firearmAction;
    const firearm = firearmAction ? getBanditFirearm(enemy) : undefined;
    if (firearm && firearmAction) {
      if (firearmAction.ticks > 1) {
        return { ...enemy, firearmAction: { ...firearmAction, ticks: firearmAction.ticks - 1 } };
      }
      const bullets = this.bullets.get(room.id) ?? [];
      for (const direction of firearmDirections(
        firearm,
        firearmAction.direction,
        firearmAction.direction,
      )) {
        bullets.push({
          id: `bullet-${this.idCounter++}`,
          roomId: room.id,
          position: { ...enemy.position },
          direction,
          owner: 'enemy',
          style: enemy.encounterKind === 'npc-hostile' ? 'npc-hostile' : 'enemy',
          flight: firearmFlight(firearm),
          ...(firearmAction.actorShot ? { actorShot: firearmAction.actorShot } : {}),
        });
      }
      this.bullets.set(room.id, bullets);
      return {
        ...enemy,
        firearmAction: undefined,
        flashTicks: 2,
        fireCooldown: firearm.aim === 'free' ? 20 : 12,
      };
    }
    const action = enemy.arcaneAction;
    if (!action) return undefined;
    if (action.ticks > 1) {
      return { ...enemy, arcaneAction: { ...action, ticks: action.ticks - 1 } };
    }
    if (action.kind === 'drink' && enemy.carriedPotion) {
      return {
        ...enemy,
        arcaneAction: undefined,
        carriedPotion: null,
        potionEffect: enemy.carriedPotion === 'potion-shield' ? 'shield' : 'speed',
        potionTicks: enemy.carriedPotion === 'potion-shield' ? 70 : 90,
      };
    }
    if (action.kind === 'firebolt' && action.direction) {
      const direction = action.direction;
      const x = enemy.position.x + direction.x;
      const y = enemy.position.y + direction.y;
      if (
        x >= 0 &&
        y >= 0 &&
        x < this.grid.cols &&
        y < this.grid.rows &&
        room.layout[y]?.[x] !== '#' &&
        room.layout[y]?.[x] !== '%'
      ) {
        const bullets = this.bullets.get(room.id) ?? [];
        bullets.push({
          id: `bullet-${this.idCounter++}`,
          roomId: room.id,
          position: { ...enemy.position },
          direction,
          owner: 'enemy',
          style: 'enemy',
          magic: 'firebolt',
          ...(action.actorShot ? { actorShot: action.actorShot } : {}),
        });
        this.bullets.set(room.id, bullets);
      }
      return { ...enemy, arcaneAction: undefined, fireCooldown: 14, flashTicks: 2 };
    }
    return undefined;
  }

  /** Specializations share the ordinary shell telegraph and its committed aim. */
  beginFactionEnemyAction(
    enemy: EnemyInstance,
    room: RoomSnapshot,
    target: Vector2Like,
    actorShot: NonNullable<BulletInstance['actorShot']>,
  ): EnemyInstance | undefined {
    const distance = manhattanDistance(enemy.position, target);
    if (distance <= 1) return undefined;
    if (enemy.carriedPotion) {
      return { ...enemy, arcaneAction: { kind: 'drink', ticks: 3 } };
    }
    if (enemy.fireCooldown > 0) return undefined;
    const firearm = getBanditFirearm(enemy);
    if (firearm) {
      const heading = this.getFirearmHeading(firearm, enemy.position, target, room);
      if (!heading) return undefined;
      const duration = firearm.aim === 'free' ? 6 : 4;
      return {
        ...enemy,
        firearmId: firearm.id,
        aimDirection: heading,
        firearmAction: { direction: heading, ticks: duration, duration, actorShot },
      };
    }
    if (enemy.arcaneRole === 'wizard') {
      const shot = this.tryCreateShot(enemy, target, room);
      if (shot) {
        return {
          ...enemy,
          aimDirection: shot.direction,
          arcaneAction: { kind: 'firebolt', ticks: 4, direction: shot.direction, actorShot },
        };
      }
    }
    return undefined;
  }

  stepEnemies(params: EnemyStepParams): EnemyStepResult {
    this.farm = params.farm;
    const { getRoom, snake, currentRoomId, snakeDirection } = params;
    const head = snake[0];
    if (!head) {
      return { bulletHits: 0, meleeHits: 0 };
    }

    const roomEnemies = this.enemies.get(currentRoomId) ?? [];
    if (roomEnemies.length === 0) {
      return { bulletHits: 0, meleeHits: 0 };
    }

    const room = getRoom(currentRoomId);
    const headLocal = globalToLocal(currentRoomId, head, this.grid);
    const nextEnemies: EnemyInstance[] = [];
    let meleeHits = 0;
    let meleeHitStyle: BulletInstance['style'] | undefined;
    const occupied = new Set(roomEnemies.map((enemy) => `${enemy.position.x},${enemy.position.y}`));
    occupied.add(`${headLocal.x},${headLocal.y}`);

    for (let enemy of roomEnemies) {
      if (params.factionHandledEnemyIds?.has(enemy.id)) {
        nextEnemies.push(enemy);
        continue;
      }
      enemy = withBanditArcana(enemy);
      const firearm = getBanditFirearm(enemy);
      if (firearm && enemy.firearmId === undefined) enemy = { ...enemy, firearmId: firearm.id };
      if ((enemy.potionTicks ?? 0) > 0) enemy = { ...enemy, potionTicks: enemy.potionTicks! - 1 };
      if (this.farm?.carrying?.(enemy.id)) {
        occupied.delete(`${enemy.position.x},${enemy.position.y}`);
        if (enemy.moveCooldown > 0) {
          nextEnemies.push({ ...enemy, moveCooldown: enemy.moveCooldown - 1 });
          continue;
        }
        const exits = [
          { x: 0, y: enemy.position.y },
          { x: this.grid.cols - 1, y: enemy.position.y },
          { x: enemy.position.x, y: 0 },
          { x: enemy.position.x, y: this.grid.rows - 1 },
        ];
        exits.sort(
          (a, b) =>
            Math.abs(a.x - enemy.position.x) +
            Math.abs(a.y - enemy.position.y) -
            Math.abs(b.x - enemy.position.x) -
            Math.abs(b.y - enemy.position.y),
        );
        const exit = exits[0];
        const onBoundary =
          enemy.position.x === 0 ||
          enemy.position.x === this.grid.cols - 1 ||
          enemy.position.y === 0 ||
          enemy.position.y === this.grid.rows - 1;
        const position = onBoundary
          ? enemy.position
          : exit
            ? this.tryMoveEnemyAway(
                enemy,
                room,
                { x: 2 * enemy.position.x - exit.x, y: 2 * enemy.position.y - exit.y },
                occupied,
              )
            : enemy.position;
        const [rx, ry, rz] = currentRoomId.split(',').map(Number);
        const dx = position.x === 0 ? -1 : position.x === this.grid.cols - 1 ? 1 : 0;
        const dy = dx ? 0 : position.y === 0 ? -1 : position.y === this.grid.rows - 1 ? 1 : 0;
        const destination = `${rx + dx},${ry + dy},${rz}`;
        const arrival = {
          x: dx ? (dx < 0 ? this.grid.cols - 1 : 0) : position.x,
          y: dy ? (dy < 0 ? this.grid.rows - 1 : 0) : position.y,
        };
        if (
          (dx || dy) &&
          Number.isFinite(rx) &&
          !this.farm.isSolid(getRoom(destination), arrival.x, arrival.y) &&
          getRoom(destination).layout[arrival.y]?.[arrival.x] !== '~'
        ) {
          const visitors = this.enemies.get(destination) ?? [];
          visitors.push({
            ...enemy,
            actorId: enemy.actorId ?? `enemy:${currentRoomId}:${enemy.id}`,
            roomId: destination,
            position: arrival,
            moveCooldown: 5,
          });
          this.enemies.set(destination, visitors);
          this.farm.departed?.(currentRoomId, enemy.id, destination, arrival);
          continue;
        }
        nextEnemies.push({ ...enemy, position, moveCooldown: 5 });
        occupied.add(`${position.x},${position.y}`);
        continue;
      }
      if (enemy.encounterKind === 'rival-snake' || enemy.encounterKind === 'roaming-snake') {
        nextEnemies.push({
          ...enemy,
          fireCooldown: 999,
          moveCooldown: enemy.moveCooldown,
          flashTicks: Math.max(0, enemy.flashTicks - 1),
        });
        continue;
      }

      if ((enemy.chillTicks ?? 0) > 0) {
        // Chilled enemies hold position, aim, and breath until the rime thaws.
        nextEnemies.push({
          ...enemy,
          flashTicks: Math.max(0, enemy.flashTicks - 1),
          chillTicks: Math.max(0, (enemy.chillTicks ?? 0) - 1),
        });
        continue;
      }

      if (enemy.position.x === headLocal.x && enemy.position.y === headLocal.y) {
        nextEnemies.push({
          ...enemy,
          fireCooldown: Math.max(0, enemy.fireCooldown - 1),
          flashTicks: Math.max(0, enemy.flashTicks - 1),
        });
        continue;
      }

      let nextCooldown = enemy.fireCooldown - 1;
      let moveCooldown = enemy.moveCooldown - 1;
      let position = enemy.position;
      let aimDirection = enemy.aimDirection;
      let flashTicks = Math.max(0, enemy.flashTicks - 1);

      const bandit = isBanditEnemy(enemy);
      const track =
        bandit || enemy.arcaneRole !== undefined
          ? trackActorTarget(
              room,
              enemy.position,
              headLocal,
              enemy.lastKnownPlayerPosition,
              encounterSightRadius(this.grid.cols),
              (cell) => Boolean(this.farm?.isSolid(room, cell.x, cell.y)),
            )
          : undefined;
      const cropTarget =
        bandit && !track?.lastKnown
          ? this.farm?.target(room.id, enemy.position, 'steal')
          : undefined;
      if (track) {
        enemy = { ...enemy, lastKnownPlayerPosition: track.lastKnown };
        if (track.lastKnown && !cropTarget && moveCooldown > 1) moveCooldown = 1;
      }
      const committed = this.advanceCommittedEnemyAction(enemy, room);
      if (committed) {
        nextEnemies.push(committed);
        continue;
      }
      if (enemy.firearmAction || enemy.arcaneAction) {
        enemy = { ...enemy, firearmAction: undefined, arcaneAction: undefined };
      }
      const visible = track?.visible === true;
      if (
        enemy.carriedPotion &&
        visible &&
        !cropTarget &&
        manhattanDistance(enemy.position, headLocal) > 1
      ) {
        nextEnemies.push({ ...enemy, arcaneAction: { kind: 'drink', ticks: 3 } });
        continue;
      }
      const snakeCharging =
        (!bandit || (track?.visible === true && snake.length >= 6)) &&
        this.isSnakeChargingEnemy(enemy.position, headLocal, snakeDirection);

      occupied.delete(`${enemy.position.x},${enemy.position.y}`);
      if (
        enemy.potionEffect === 'speed' &&
        (enemy.potionTicks ?? 0) > 0 &&
        enemy.potionTicks! % 3 === 0
      )
        moveCooldown -= 1;
      if (moveCooldown <= 0) {
        if (enemy.encounterKind === 'shark') {
          position = this.tryMoveShark(enemy, room, headLocal, occupied);
        } else {
          position = cropTarget
            ? this.tryMoveEnemyAway(
                enemy,
                room,
                { x: 2 * enemy.position.x - cropTarget.x, y: 2 * enemy.position.y - cropTarget.y },
                occupied,
              )
            : track?.lastKnown && !snakeCharging
              ? this.tryMoveBanditToward(enemy, room, track.lastKnown, occupied)
              : snakeCharging
                ? this.tryMoveEnemyAway(enemy, room, headLocal, occupied)
                : this.tryMoveEnemy(enemy, room, headLocal, occupied);
        }
        this.farm?.contact(room.id, enemy.id, position, bandit ? 'steal' : 'destroy');
        moveCooldown =
          track?.lastKnown && !cropTarget && !snakeCharging
            ? 1
            : enemy.encounterKind === 'shark'
              ? 2 + Math.floor(this.rng() * 2)
              : enemy.encounterKind === 'duelist'
                ? (snakeCharging ? 4 : 2) + Math.floor(this.rng() * 2)
                : enemy.encounterKind === 'goblin'
                  ? (snakeCharging ? 5 : 3) + Math.floor(this.rng() * 3)
                  : enemy.encounterKind === 'npc-hostile'
                    ? (snakeCharging ? 4 : 2) + Math.floor(this.rng() * 3)
                    : (snakeCharging ? 7 : 5) + Math.floor(this.rng() * 5);
      }

      const adjacentToHead =
        Math.abs(position.x - headLocal.x) + Math.abs(position.y - headLocal.y) === 1;
      if (
        nextCooldown <= 0 &&
        !snakeCharging &&
        !(adjacentToHead && canHumanoidSlash(enemy.encounterKind)) &&
        enemy.encounterKind !== 'shark' &&
        ((!bandit && enemy.arcaneRole !== 'wizard') || track?.visible)
      ) {
        if (firearm) {
          const heading = this.getFirearmHeading(firearm, position, headLocal, room);
          if (heading) {
            const duration = firearm.aim === 'free' ? 6 : 4;
            nextEnemies.push({
              ...enemy,
              position,
              moveCooldown,
              aimDirection: heading,
              firearmAction: { direction: heading, ticks: duration, duration },
            });
            occupied.add(`${position.x},${position.y}`);
            continue;
          }
        }
        const shot = firearm ? null : this.tryCreateShot({ ...enemy, position }, headLocal, room);
        if (shot && enemy.arcaneRole === 'wizard') {
          nextEnemies.push({
            ...enemy,
            position,
            aimDirection: shot.direction,
            arcaneAction: { kind: 'firebolt', ticks: 4, direction: shot.direction },
            moveCooldown,
          });
          occupied.add(`${position.x},${position.y}`);
          continue;
        }
        if (shot) {
          const bullets = this.bullets.get(currentRoomId) ?? [];
          bullets.push(shot, ...this.createBonusShots(enemy, shot, room));
          this.bullets.set(currentRoomId, bullets);
          aimDirection = shot.direction;
          flashTicks = 2;
          nextEnemies.push({
            ...enemy,
            position,
            moveCooldown,
            aimDirection,
            flashTicks,
            fireCooldown:
              enemy.encounterKind === 'duelist'
                ? 4 + Math.floor(this.rng() * 3)
                : enemy.encounterKind === 'goblin'
                  ? 7 + Math.floor(this.rng() * 4)
                  : enemy.encounterKind === 'npc-hostile'
                    ? 5 + Math.floor(this.rng() * 3)
                    : 12 + Math.floor(this.rng() * 6),
          });
          continue;
        }
      }

      const trackedAim = this.resolveAimDirection(position, headLocal) ?? aimDirection;
      if (adjacentToHead && canHumanoidSlash(enemy.encounterKind) && nextCooldown <= 0) {
        meleeHits += 1;
        meleeHitStyle =
          enemy.encounterKind === 'goblin'
            ? 'goblin'
            : enemy.encounterKind === 'duelist'
              ? 'duelist'
              : enemy.encounterKind === 'npc-hostile'
                ? 'npc-hostile'
                : 'enemy';
        flashTicks = Math.max(flashTicks, 2);
        nextCooldown = enemy.encounterKind === 'goblin' ? 4 : 5;
      }

      nextEnemies.push({
        ...enemy,
        position,
        moveCooldown,
        aimDirection: trackedAim,
        flashTicks,
        fireCooldown: snakeCharging ? Math.max(2, nextCooldown) : Math.max(0, nextCooldown),
      });
      occupied.add(`${position.x},${position.y}`);
    }

    if (nextEnemies.length > 0) {
      this.enemies.set(currentRoomId, nextEnemies);
    } else {
      this.enemies.delete(currentRoomId);
    }
    return { bulletHits: 0, meleeHits, hitStyle: meleeHitStyle };
  }

  consumeEnemyAt(
    roomId: string,
    head: Vector2Like,
    canConsume: (enemy: EnemyInstance) => boolean = () => true,
  ): { eaten: boolean; enemy?: EnemyInstance } {
    const enemies = this.enemies.get(roomId) ?? [];
    if (enemies.length === 0) {
      return { eaten: false };
    }

    const headLocal = globalToLocal(roomId, head, this.grid);
    const target = enemies.find(
      (enemy) =>
        enemy.position.x === headLocal.x &&
        enemy.position.y === headLocal.y &&
        canEatEnemyKind(enemy.encounterKind) &&
        canConsume(enemy),
    );
    if (!target) {
      return { eaten: false };
    }
    const remaining = enemies.filter((enemy) => enemy.id !== target.id);

    if (remaining.length === enemies.length) {
      return { eaten: false };
    }

    if (remaining.length > 0) {
      this.enemies.set(roomId, remaining);
    } else {
      this.enemies.delete(roomId);
    }

    return { eaten: true, enemy: target };
  }

  getRivalSnakes(): readonly EnemyInstance[] {
    const rivals: EnemyInstance[] = [];
    for (const enemies of this.enemies.values()) {
      rivals.push(...enemies.filter((enemy) => enemy.encounterKind === 'rival-snake'));
    }
    return rivals;
  }

  updateEnemy(enemy: EnemyInstance): void {
    for (const [roomId, enemies] of this.enemies) {
      const index = enemies.findIndex((candidate) => candidate.id === enemy.id);
      if (index < 0) {
        continue;
      }
      const nextEnemies = enemies.filter((candidate) => candidate.id !== enemy.id);
      if (nextEnemies.length > 0) {
        this.enemies.set(roomId, nextEnemies);
      } else {
        this.enemies.delete(roomId);
      }
      const targetRoomEnemies = this.enemies.get(enemy.roomId) ?? [];
      targetRoomEnemies.push(enemy);
      this.enemies.set(enemy.roomId, targetRoomEnemies);
      return;
    }
  }

  removeEnemy(enemyId: string): EnemyInstance | null {
    for (const [roomId, enemies] of this.enemies) {
      const target = enemies.find((enemy) => enemy.id === enemyId);
      if (!target) {
        continue;
      }
      const remaining = enemies.filter((enemy) => enemy.id !== enemyId);
      if (remaining.length > 0) {
        this.enemies.set(roomId, remaining);
      } else {
        this.enemies.delete(roomId);
      }
      return target;
    }
    return null;
  }

  getEnemiesInRoom(roomId: string): readonly EnemyInstance[] {
    return this.enemies.get(roomId) ?? [];
  }

  getBulletsInRoom(roomId: string): readonly BulletInstance[] {
    return this.bullets.get(roomId) ?? [];
  }

  hasHarmfulOccupantAt(roomId: string, worldPosition: Vector2Like): boolean {
    return this.getHarmfulOccupantAt(roomId, worldPosition) !== null;
  }

  getHarmfulOccupantAt(
    roomId: string,
    worldPosition: Vector2Like,
    isHarmful: (enemy: EnemyInstance) => boolean = () => true,
  ): EnemyInstance | null {
    const local = globalToLocal(roomId, worldPosition, this.grid);
    return (
      (this.enemies.get(roomId) ?? []).find(
        (enemy) =>
          enemy.position.x === local.x &&
          enemy.position.y === local.y &&
          enemy.encounterKind !== 'enemy' &&
          enemy.encounterKind !== 'rival-snake' &&
          enemy.encounterKind !== 'roaming-snake' &&
          isHarmful(enemy),
      ) ?? null
    );
  }

  fireEnemyBullet(roomId: string, origin: Vector2Like, direction: Vector2Like): void {
    if (
      !Number.isInteger(origin.x) ||
      !Number.isInteger(origin.y) ||
      origin.x < 0 ||
      origin.x >= this.grid.cols ||
      origin.y < 0 ||
      origin.y >= this.grid.rows ||
      !Number.isInteger(direction.x) ||
      !Number.isInteger(direction.y) ||
      Math.abs(direction.x) > 1 ||
      Math.abs(direction.y) > 1 ||
      (!direction.x && !direction.y)
    )
      return;
    const bullets = this.bullets.get(roomId) ?? [];
    bullets.push({
      id: `bullet-${this.idCounter++}`,
      roomId,
      position: origin,
      direction,
      owner: 'enemy',
      style: 'npc-hostile',
    });
    this.bullets.set(roomId, bullets);
  }

  fireAdvancedProjectile(
    roomId: string,
    origin: Vector2Like,
    direction: Vector2Like,
    flight: NonNullable<BulletInstance['flight']>,
    ownerPlayerId: string,
  ): boolean {
    return this.enqueueAdvancedProjectile(roomId, origin, direction, flight, {
      owner: 'player',
      ownerPlayerId,
      style: 'player',
    });
  }

  fireNpcProjectile(
    roomId: string,
    origin: Vector2Like,
    direction: Vector2Like,
    flight: NonNullable<BulletInstance['flight']>,
    sourceActorId?: string,
  ): boolean {
    return this.enqueueAdvancedProjectile(roomId, origin, direction, flight, {
      owner: 'enemy',
      style: 'npc-hostile',
      ...(sourceActorId ? { actorShot: { sourceActorId } } : {}),
    });
  }

  /** Classic grid firebolts retain the same source attribution as other Actor projectiles. */
  fireActorMagicProjectile(
    roomId: string,
    origin: Vector2Like,
    direction: Vector2Like,
    sourceActorId: string,
    targetActorId?: string,
  ): void {
    const bullets = this.bullets.get(roomId) ?? [];
    bullets.push({
      id: `bullet-${this.idCounter++}`,
      roomId,
      position: { ...origin },
      direction: { ...direction },
      owner: 'enemy',
      style: 'npc-hostile',
      magic: 'firebolt',
      actorShot: { sourceActorId, targetActorId },
    });
    this.bullets.set(roomId, bullets);
  }

  fireActorProjectile(
    roomId: string,
    origin: Vector2Like,
    direction: Vector2Like,
    flight: NonNullable<BulletInstance['flight']>,
    sourceActorId: string,
    targetActorId: string,
  ): boolean {
    if (sourceActorId === targetActorId) return false;
    return this.enqueueAdvancedProjectile(roomId, origin, direction, flight, {
      owner: 'enemy',
      style: 'npc-hostile',
      actorShot: { sourceActorId, targetActorId },
    });
  }

  private enqueueAdvancedProjectile(
    roomId: string,
    origin: Vector2Like,
    direction: Vector2Like,
    flight: NonNullable<BulletInstance['flight']>,
    ownership: Pick<BulletInstance, 'owner' | 'ownerPlayerId' | 'style' | 'actorShot'>,
  ): boolean {
    const aim = normalizedAim(direction);
    if (
      !aim ||
      !Number.isFinite(flight.remaining) ||
      !Number.isFinite(flight.speed) ||
      flight.remaining <= 0 ||
      flight.speed <= 0
    )
      return false;
    const bullets = this.bullets.get(roomId) ?? [];
    bullets.push({
      id: `bullet-${this.idCounter++}`,
      roomId,
      position: { ...origin },
      direction: aim,
      ...ownership,
      flight: { ...flight },
    });
    this.bullets.set(roomId, bullets);
    return true;
  }

  firePlayerBullet(
    roomId: string,
    origin: Vector2Like,
    direction: Vector2Like,
    ownerPlayerId?: string,
    magic?: BulletInstance['magic'],
  ): boolean {
    const spawnX = origin.x + direction.x;
    const spawnY = origin.y + direction.y;
    if (spawnX < 0 || spawnX >= this.grid.cols || spawnY < 0 || spawnY >= this.grid.rows) {
      return false;
    }

    const directHit = (this.enemies.get(roomId) ?? []).find(
      (enemy) => enemy.position.x === spawnX && enemy.position.y === spawnY,
    );
    if (directHit) {
      this.damageEnemyById(roomId, directHit.id, 1);
      return true;
    }

    const bullets = this.bullets.get(roomId) ?? [];
    bullets.push({
      id: `bullet-${this.idCounter++}`,
      roomId,
      position: { x: spawnX, y: spawnY },
      direction,
      owner: 'player',
      ownerPlayerId,
      magic,
      style: 'player',
    });
    this.bullets.set(roomId, bullets);
    return true;
  }

  damageEnemyAt(
    roomId: string,
    worldPosition: Vector2Like,
    damage = 1,
  ): { hit: boolean; defeated?: EnemyInstance } {
    const local = globalToLocal(roomId, worldPosition, this.grid);
    const target = (this.enemies.get(roomId) ?? []).find((enemy) =>
      (enemy.body?.length ? enemy.body : [enemy.position]).some(
        (part) => part.x === local.x && part.y === local.y,
      ),
    );
    if (!target) {
      return { hit: false };
    }
    return this.damageEnemyTarget(roomId, target.id, damage);
  }

  /** Damage a selected identity rather than accidentally choosing a co-located enemy. */
  damageEnemyTarget(
    roomId: string,
    enemyId: string,
    damage: number,
  ): { hit: boolean; defeated?: EnemyInstance } {
    if (
      !Number.isFinite(damage) ||
      damage <= 0 ||
      !this.getEnemiesInRoom(roomId).some((enemy) => enemy.id === enemyId)
    ) {
      return { hit: false };
    }
    return { hit: true, defeated: this.damageEnemyById(roomId, enemyId, damage) };
  }

  isEnemyChilled(enemyId: string): boolean {
    for (const enemies of this.enemies.values()) {
      const enemy = enemies.find((candidate) => candidate.id === enemyId);
      if (enemy) {
        return (enemy.chillTicks ?? 0) > 0;
      }
    }
    return false;
  }

  /**
   * Freeze every enemy within Manhattan `radius` of the world origin.
   * Chilled enemies hold still, hold their aim, and hold their breath.
   */
  applyChill(roomId: string, worldOrigin: Vector2Like, radius: number, ticks: number): number {
    const origin = globalToLocal(roomId, worldOrigin, this.grid);
    const enemies = this.enemies.get(roomId) ?? [];
    const radiusClamped = Math.max(0, Math.floor(radius));
    const duration = Math.max(0, Math.floor(ticks));
    if (duration <= 0) {
      return 0;
    }
    let chilled = 0;
    const next = enemies.map((enemy) => {
      const inRange = (enemy.body?.length ? enemy.body : [enemy.position]).some(
        (part) => Math.abs(part.x - origin.x) + Math.abs(part.y - origin.y) <= radiusClamped,
      );
      if (!inRange) return enemy;
      chilled += 1;
      return {
        ...enemy,
        chillTicks: Math.max(duration, enemy.chillTicks ?? 0),
        flashTicks: Math.max(enemy.flashTicks, 1),
      };
    });
    if (chilled > 0) {
      this.enemies.set(roomId, next);
    }
    return chilled;
  }

  /**
   * Frost Nova: rime passes through the room, nipping every enemy in radius
   * and leaving them chilled for the given number of enemy steps.
   */
  frostNova(
    roomId: string,
    worldOrigin: Vector2Like,
    radius: number,
    damage = 1,
    chillTicks = 5,
  ): { chilled: number; affected: Vector2Like[]; defeated: EnemyInstance[] } {
    const origin = globalToLocal(roomId, worldOrigin, this.grid);
    const enemies = this.enemies.get(roomId) ?? [];
    const radiusClamped = Math.max(0, Math.floor(radius));
    const inRadius = enemies.filter((enemy) => {
      const distance =
        Math.abs(enemy.position.x - origin.x) + Math.abs(enemy.position.y - origin.y);
      return distance <= radiusClamped;
    });
    const affected: Vector2Like[] = [];
    const defeated: EnemyInstance[] = [];
    for (const enemy of inRadius) {
      const world = localToGlobal(roomId, enemy.position, this.grid);
      const hit = this.damageEnemyAt(roomId, world, Math.max(1, Math.floor(damage)));
      affected.push({ x: enemy.position.x, y: enemy.position.y });
      if (hit.defeated) {
        defeated.push(hit.defeated);
      }
    }
    if (affected.length > 0) {
      this.applyChill(roomId, worldOrigin, radiusClamped, chillTicks);
    }
    return { chilled: affected.length, affected, defeated };
  }

  getDuelBossInRoom(roomId: string): DuelBossDisplay | null {
    const duelist = (this.enemies.get(roomId) ?? []).find(
      (enemy) => enemy.encounterKind === 'duelist',
    );
    if (!duelist || duelist.currentHearts === undefined || duelist.maxHearts === undefined) {
      return null;
    }
    const [roomX, roomY] = !parseCoordinateRoomId(roomId) ? [0, 0] : roomId.split(',').map(Number);
    return {
      id: duelist.id,
      name: duelist.name ?? 'Nameless Horror',
      health: duelist.currentHearts,
      maxHealth: duelist.maxHearts,
      roomId,
      body: [
        {
          x: roomX * this.grid.cols + duelist.position.x,
          y: roomY * this.grid.rows + duelist.position.y,
        },
      ],
    };
  }

  hasEnemyWithId(id: string): boolean {
    for (const enemies of this.enemies.values()) {
      if (enemies.some((enemy) => enemy.id === id)) {
        return true;
      }
    }
    return false;
  }

  private getFirearmHeading(
    firearm: FirearmDefinition,
    from: Vector2Like,
    target: Vector2Like,
    room: RoomSnapshot,
  ): Vector2Like | undefined {
    const heading = npcFirearmHeading(firearm, from, target);
    if (!heading) return undefined;
    if (
      traceProjectileCells(from, target).some(
        (cell) =>
          room.layout[cell.y]?.[cell.x] === '#' ||
          room.layout[cell.y]?.[cell.x] === '%' ||
          this.farm?.isSolid(room, cell.x, cell.y),
      )
    )
      return undefined;
    return heading;
  }

  private tryCreateShot(
    enemy: EnemyInstance,
    headLocal: Vector2Like,
    room: RoomSnapshot,
  ): BulletInstance | null {
    let direction: Vector2Like | null = null;

    if (enemy.position.x === headLocal.x) {
      direction = { x: 0, y: headLocal.y > enemy.position.y ? 1 : -1 };
    } else if (enemy.position.y === headLocal.y) {
      direction = { x: headLocal.x > enemy.position.x ? 1 : -1, y: 0 };
    }

    if (!direction) {
      return null;
    }

    let cx = enemy.position.x + direction.x;
    let cy = enemy.position.y + direction.y;

    while (cx >= 0 && cx < this.grid.cols && cy >= 0 && cy < this.grid.rows) {
      if (room.layout[cy]?.[cx] === '#' || room.layout[cy]?.[cx] === '%') {
        return null;
      }
      if (cx === headLocal.x && cy === headLocal.y) {
        break;
      }
      cx += direction.x;
      cy += direction.y;
    }

    if (cx !== headLocal.x || cy !== headLocal.y) {
      return null;
    }

    const spawnX = enemy.position.x + direction.x;
    const spawnY = enemy.position.y + direction.y;
    if (
      spawnX < 0 ||
      spawnX >= this.grid.cols ||
      spawnY < 0 ||
      spawnY >= this.grid.rows ||
      room.layout[spawnY]?.[spawnX] === '#' ||
      room.layout[spawnY]?.[spawnX] === '%'
    ) {
      return null;
    }

    return {
      id: `bullet-${this.idCounter++}`,
      roomId: enemy.roomId,
      position: { x: spawnX, y: spawnY },
      direction,
      owner: 'enemy',
      style:
        enemy.encounterKind === 'npc-hostile'
          ? 'npc-hostile'
          : enemy.encounterKind === 'goblin'
            ? 'goblin'
            : enemy.encounterKind === 'duelist' && enemy.id === 'freak-joey'
              ? 'freak-joey'
              : enemy.encounterKind === 'duelist'
                ? 'duelist'
                : 'enemy',
    };
  }

  private createBonusShots(
    enemy: EnemyInstance,
    shot: BulletInstance,
    room: RoomSnapshot,
  ): BulletInstance[] {
    if (enemy.encounterKind !== 'duelist') {
      return [];
    }

    const origin = shot.position;
    const orthogonal =
      shot.direction.x !== 0
        ? [
            { x: 0, y: -1 },
            { x: 0, y: 1 },
          ]
        : [
            { x: -1, y: 0 },
            { x: 1, y: 0 },
          ];

    const candidates = orthogonal.filter((direction) => {
      const nx = origin.x + direction.x;
      const ny = origin.y + direction.y;
      return (
        nx >= 0 &&
        nx < this.grid.cols &&
        ny >= 0 &&
        ny < this.grid.rows &&
        room.layout[ny]?.[nx] !== '#'
      );
    });

    const selected =
      enemy.id === 'freak-joey'
        ? candidates
        : candidates.length > 0
          ? [candidates[Math.floor(this.rng() * candidates.length)]]
          : [];

    return selected.map((direction) => ({
      id: `bullet-${this.idCounter++}`,
      roomId: enemy.roomId,
      position: origin,
      direction,
      owner: 'enemy' as const,
      style: enemy.id === 'freak-joey' ? 'freak-joey' : 'duelist',
    }));
  }

  private tryMoveBanditToward(
    enemy: EnemyInstance,
    room: RoomSnapshot,
    target: Vector2Like,
    occupied: ReadonlySet<string>,
  ): Vector2Like {
    const canStandAt = (position: Vector2Like): boolean =>
      this.isDryEnemyTile(room.layout[position.y]?.[position.x]) &&
      !occupied.has(`${position.x},${position.y}`) &&
      !this.farm?.isSolid(room, position.x, position.y);
    const goals = CARDINAL_DIRECTIONS.map((direction) => ({
      x: target.x + direction.x,
      y: target.y + direction.y,
    })).filter(canStandAt);
    const path = findActorGridPath({
      start: enemy.position,
      goals,
      canStandAt,
      maxNodes: this.grid.cols * this.grid.rows,
    });
    return path?.path[1] ?? enemy.position;
  }

  private tryMoveEnemy(
    enemy: EnemyInstance,
    room: RoomSnapshot,
    headLocal: Vector2Like,
    occupied: ReadonlySet<string>,
  ): Vector2Like {
    const directions: Vector2Like[] = [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ];

    const shuffled = directions
      .map((direction) => ({ direction, roll: this.rng() }))
      .sort((a, b) => a.roll - b.roll)
      .map((entry) => entry.direction);

    for (const direction of shuffled) {
      const next = {
        x: enemy.position.x + direction.x,
        y: enemy.position.y + direction.y,
      };
      if (next.x < 0 || next.x >= this.grid.cols || next.y < 0 || next.y >= this.grid.rows) {
        continue;
      }
      if (
        !this.isDryEnemyTile(room.layout[next.y]?.[next.x]) ||
        this.farm?.isSolid(room, next.x, next.y)
      ) {
        continue;
      }
      if (next.x === headLocal.x && next.y === headLocal.y) {
        continue;
      }
      if (occupied.has(`${next.x},${next.y}`)) {
        continue;
      }
      return next;
    }

    return enemy.position;
  }

  private tryMoveEnemyAway(
    enemy: EnemyInstance,
    room: RoomSnapshot,
    headLocal: Vector2Like,
    occupied: ReadonlySet<string>,
  ): Vector2Like {
    const dx = Math.sign(enemy.position.x - headLocal.x);
    const dy = Math.sign(enemy.position.y - headLocal.y);
    const preferred: Vector2Like[] = [];
    if (
      Math.abs(enemy.position.x - headLocal.x) >= Math.abs(enemy.position.y - headLocal.y) &&
      dx !== 0
    ) {
      preferred.push({ x: dx, y: 0 });
    }
    if (dy !== 0) {
      preferred.push({ x: 0, y: dy });
    }
    if (dx !== 0 && !preferred.some((dir) => dir.x === dx && dir.y === 0)) {
      preferred.push({ x: dx, y: 0 });
    }
    preferred.push(
      ...[
        { x: 1, y: 0 },
        { x: -1, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: -1 },
      ].sort(() => this.rng() - 0.5),
    );

    let best = enemy.position;
    let bestDistance =
      Math.abs(enemy.position.x - headLocal.x) + Math.abs(enemy.position.y - headLocal.y);
    for (const direction of preferred) {
      const next = {
        x: enemy.position.x + direction.x,
        y: enemy.position.y + direction.y,
      };
      if (
        next.x < 0 ||
        next.x >= this.grid.cols ||
        next.y < 0 ||
        next.y >= this.grid.rows ||
        !this.isDryEnemyTile(room.layout[next.y]?.[next.x]) ||
        this.farm?.isSolid(room, next.x, next.y)
      ) {
        continue;
      }
      if (occupied.has(`${next.x},${next.y}`)) {
        continue;
      }
      const distance = Math.abs(next.x - headLocal.x) + Math.abs(next.y - headLocal.y);
      if (distance > bestDistance) {
        best = next;
        bestDistance = distance;
      }
    }
    return best;
  }

  private tryMoveShark(
    enemy: EnemyInstance,
    room: RoomSnapshot,
    headLocal: Vector2Like,
    occupied: ReadonlySet<string>,
  ): Vector2Like {
    const dx = Math.sign(headLocal.x - enemy.position.x);
    const dy = Math.sign(headLocal.y - enemy.position.y);
    const preferred: Vector2Like[] = [];
    if (
      Math.abs(headLocal.x - enemy.position.x) >= Math.abs(headLocal.y - enemy.position.y) &&
      dx !== 0
    ) {
      preferred.push({ x: dx, y: 0 });
    }
    if (dy !== 0) {
      preferred.push({ x: 0, y: dy });
    }
    if (dx !== 0 && !preferred.some((dir) => dir.x === dx && dir.y === 0)) {
      preferred.push({ x: dx, y: 0 });
    }
    preferred.push(
      ...[
        { x: 1, y: 0 },
        { x: -1, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: -1 },
      ].sort(() => this.rng() - 0.5),
    );

    for (const direction of preferred) {
      const next = {
        x: enemy.position.x + direction.x,
        y: enemy.position.y + direction.y,
      };
      if (next.x < 0 || next.x >= this.grid.cols || next.y < 0 || next.y >= this.grid.rows) {
        continue;
      }
      if (next.x === headLocal.x && next.y === headLocal.y) {
        return next;
      }
      if (occupied.has(`${next.x},${next.y}`)) {
        continue;
      }
      if (room.layout[next.y]?.[next.x] !== '~') {
        continue;
      }
      return next;
    }

    return enemy.position;
  }

  private isDryEnemyTile(tile: string | undefined): boolean {
    return Boolean(tile && '.OEWTSAMRUNPFLG'.includes(tile));
  }

  private toLocalOccupied(roomId: string, occupied: readonly Vector2Like[]): Vector2Like[] {
    if (!parseCoordinateRoomId(roomId)) {
      return occupied.map((segment) => ({ ...segment }));
    }
    const [roomX, roomY] = roomId.split(',').map(Number);
    return occupied.map((segment) => {
      if (
        segment.x >= roomX * this.grid.cols &&
        segment.x < (roomX + 1) * this.grid.cols &&
        segment.y >= roomY * this.grid.rows &&
        segment.y < (roomY + 1) * this.grid.rows
      ) {
        return globalToLocal(roomId, segment, this.grid);
      }
      return segment;
    });
  }

  private isSnakeChargingEnemy(
    enemyPosition: Vector2Like,
    headLocal: Vector2Like,
    snakeDirection: Vector2Like,
  ): boolean {
    if (snakeDirection.x !== 0 && headLocal.y === enemyPosition.y) {
      return Math.sign(enemyPosition.x - headLocal.x) === snakeDirection.x;
    }
    if (snakeDirection.y !== 0 && headLocal.x === enemyPosition.x) {
      return Math.sign(enemyPosition.y - headLocal.y) === snakeDirection.y;
    }
    return false;
  }

  private resolveAimDirection(position: Vector2Like, headLocal: Vector2Like): Vector2Like | null {
    const dx = headLocal.x - position.x;
    const dy = headLocal.y - position.y;
    if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
      return { x: dx > 0 ? 1 : -1, y: 0 };
    }
    if (dy !== 0) {
      return { x: 0, y: dy > 0 ? 1 : -1 };
    }
    return null;
  }

  private damageEnemyById(
    roomId: string,
    enemyId: string,
    damage: number,
  ): EnemyInstance | undefined {
    const enemies = this.enemies.get(roomId) ?? [];
    const target = enemies.find((enemy) => enemy.id === enemyId);
    if (!target) {
      return undefined;
    }
    if (target.potionEffect === 'shield' && (target.potionTicks ?? 0) > 0) {
      target.potionTicks = 0;
      target.flashTicks = 2;
      return undefined;
    }
    const currentHearts = target.currentHearts ?? 1;
    const nextHearts = Math.max(0, currentHearts - Math.max(1, damage));
    target.currentHearts = nextHearts;
    if (nextHearts > 0) {
      return undefined;
    }
    const remaining = enemies.filter((enemy) => enemy.id !== enemyId);
    if (remaining.length > 0) {
      this.enemies.set(roomId, remaining);
    } else {
      this.enemies.delete(roomId);
    }
    return target;
  }
}
