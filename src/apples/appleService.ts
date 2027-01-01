import type { AppleSystemConfig, AppleTypeConfig, GridConfig } from '../config/gameConfig.js';
import type { Vector2Like } from '../core/math.js';
import type { RandomGenerator } from '../core/rng.js';
import type { WorldService } from '../world/worldService.js';
import { isChasmTile } from '../world/chasms.js';
import type { SpecialStats } from '../stats/specialTypes.js';
import type { AtmosphereState } from '../world/atmosphereTypes.js';
import { createDefaultSpecialStats } from '../stats/specialStats.js';
import { getEligibleAppleWeights } from '../stats/appleSpecial.js';
import { getSpawnPolicy } from '../world/safeZones.js';
import type {
  AppleInstance,
  AppleSnapshot,
  AppleRewards,
  AppleMoveContext,
  AppleConsumptionContext,
} from './types.js';
import { AppleRegistry } from './appleRegistry.js';
import { roomTileToWorld, roomsShareTileSpace } from '../world/roomTileMovement.js';
import { canOccupyAppleMoveTile, resolveAppleMove } from './appleMovement.js';
import { getDebugBus } from '../debug/debugRuntime.js';

export interface WeatherAppleContext {
  atmosphere: AtmosphereState;
}

export interface WeatherSpawnModifiers {
  spawnRateScalar: number;
  decayRateScalar: number;
  visibilityScalar: number;
  bonusApples: Set<string>;
  suppressedApples: Set<string>;
}

export interface AppleSpawnResult {
  snapshot: AppleSnapshot | null;
  changed: boolean;
}

export interface AppleConsumptionResult {
  fatal: boolean;
  rewards: AppleRewards;
  worldPosition: Vector2Like | null;
  changed: boolean;
  snapshot: AppleSnapshot | null;
  typeId?: string;
  consumedSpawnId?: number;
}

interface AppleSpawnOption extends Vector2Like {
  tile: string;
}

export class AppleService {
  private readonly registry: AppleRegistry;
  private readonly apples = new Map<string, AppleInstance>();
  private nextAppleId = 0;

  constructor(
    private readonly config: AppleSystemConfig,
    private readonly grid: GridConfig,
    private readonly world: WorldService,
    private readonly rng: RandomGenerator,
    private readonly getSpecialStats: () => SpecialStats = createDefaultSpecialStats,
    private readonly getLifetimeScore: () => number = () => 0,
  ) {
    this.registry = new AppleRegistry(config);
  }

  getSnapshot(roomId: string): AppleSnapshot | null {
    const apple = this.getRoomApples(roomId)[0];
    return apple ? apple.getSnapshot() : null;
  }

  getSnapshots(roomId: string): AppleSnapshot[] {
    return this.getRoomApples(roomId).map((apple) => apple.getSnapshot());
  }

  ensureApple(roomId: string, snake: Vector2Like[], score: number): AppleSpawnResult {
    const room = this.world.getRoom(roomId);
    const policy = getSpawnPolicy(room);
    if (policy.apples === 'suppress') {
      return { snapshot: null, changed: false };
    }
    if (policy.apples === 'clearExisting') {
      this.clearApple(roomId);
      return { snapshot: null, changed: false };
    }
    const existing = this.getRoomApples(roomId)[0];
    if (existing) {
      return { snapshot: existing.getSnapshot(), changed: false };
    }
    return this.spawnApple(roomId, snake, score);
  }

  spawnApple(roomId: string, snake: Vector2Like[], score: number): AppleSpawnResult {
    return this.spawnAppleWithContext(roomId, snake, score, undefined);
  }

  spawnAppleWithWeather(
    roomId: string,
    snake: Vector2Like[],
    score: number,
    atmosphere: AtmosphereState,
  ): AppleSpawnResult {
    return this.spawnAppleWithContext(roomId, snake, score, { atmosphere });
  }

  private spawnAppleWithContext(
    roomId: string,
    snake: Vector2Like[],
    score: number,
    weatherContext?: WeatherAppleContext,
  ): AppleSpawnResult {
    const room = this.world.getRoom(roomId);
    const policy = getSpawnPolicy(room);
    if (policy.apples === 'suppress') {
      return { snapshot: null, changed: false };
    }
    if (policy.apples === 'clearExisting') {
      this.clearApple(roomId);
      return { snapshot: null, changed: false };
    }
    const spawnOptions = this.collectSpawnOptions(roomId, room.layout, snake);
    if (spawnOptions.length === 0) {
      return { snapshot: null, changed: false };
    }

    const spawnIndex = Math.floor(this.rng() * spawnOptions.length);
    const position = spawnOptions[spawnIndex];
    const appleType = this.chooseAppleType(score, position.tile === '~', weatherContext);
    if (!appleType) {
      return { snapshot: null, changed: false };
    }

    const instance = this.registry.createInstance(appleType, roomId, position);
    instance.initialize({ rng: this.rng });

    this.clearRoomApple(roomId);
    this.trackApple(instance);
    this.syncRoomApples(roomId);
    const snapshot = instance.getSnapshot();
    getDebugBus()?.emit({
      type: 'apple.spawned',
      category: 'apple',
      verbosity: 'verbose',
      roomId,
      data: {
        appleId: `${roomId}:${snapshot.position.x},${snapshot.position.y}:${snapshot.typeId}`,
        appleType: snapshot.typeId,
        position: snapshot.position,
        roomId,
        score,
        modifiers: weatherContext
          ? {
              season: weatherContext.atmosphere.season,
              globalWeather: weatherContext.atmosphere.globalWeather,
            }
          : undefined,
      },
    });
    return { snapshot, changed: true };
  }

  placeApple(
    roomId: string,
    position: Vector2Like,
    typeId: string,
    snake: Vector2Like[] = [],
    allowMultiple = false,
  ): AppleSpawnResult {
    const room = this.world.getRoom(roomId);
    const tile = room.layout[position.y]?.[position.x];
    if ((tile !== '.' && tile !== '~') || isChasmTile(room, position.x, position.y)) {
      return { snapshot: this.getSnapshot(roomId), changed: false };
    }
    const global = this.toGlobal(roomId, position);
    if (this.isSnakeAtGlobal(snake, global.x, global.y)) {
      return { snapshot: this.getSnapshot(roomId), changed: false };
    }
    const appleType = this.registry.getTypes().find((type) => type.id === typeId);
    if (!appleType) {
      return { snapshot: this.getSnapshot(roomId), changed: false };
    }
    if (!allowMultiple) {
      this.clearRoomApple(roomId);
    }
    const instance = this.registry.createInstance(appleType, roomId, position);
    instance.initialize({ rng: this.rng });
    this.trackApple(instance);
    this.syncRoomApples(roomId);
    const snapshot = instance.getSnapshot();
    getDebugBus()?.emit({
      type: 'apple.spawned',
      category: 'apple',
      verbosity: 'verbose',
      roomId,
      data: {
        appleId: `${roomId}:${snapshot.position.x},${snapshot.position.y}:${snapshot.typeId}`,
        appleType: snapshot.typeId,
        position: snapshot.position,
        roomId,
        source: 'placed',
      },
    });
    return { snapshot, changed: true };
  }

  clearRoomApple(roomId: string): void {
    this.clearRoomApplesInternal(roomId);
  }

  moveApples(snake: Vector2Like[], snakeRoomId?: string): Set<string> {
    const affectedRooms = new Set<string>();
    for (const apple of Array.from(this.apples.values())) {
      const context = this.createMoveContext(
        apple,
        snakeRoomId === undefined || roomsShareTileSpace(apple.roomId, snakeRoomId) ? snake : [],
      );
      const explicitMove = apple.maybeMove(context);
      if (explicitMove) {
        const movement = this.applyMovement(
          apple,
          explicitMove.roomId,
          explicitMove.position,
          context,
        );
        if (movement) {
          affectedRooms.add(movement.from);
          affectedRooms.add(movement.to);
        }
        continue;
      }

      if (!apple.shouldAttemptMove(context)) {
        continue;
      }

      const directions = apple.getMoveDirections(context);
      const movement = this.tryDirections(apple, directions, context);
      if (movement) {
        affectedRooms.add(movement.from);
        affectedRooms.add(movement.to);
      }
    }
    return affectedRooms;
  }

  handleConsumption(
    roomId: string,
    direction: Vector2Like,
    phasing = false,
    position?: Vector2Like,
  ): AppleConsumptionResult {
    const apple = this.findApple(roomId, position) ?? null;
    if (!apple) {
      return {
        fatal: false,
        rewards: { growth: 1, bonusScore: 0 },
        worldPosition: null,
        changed: false,
        snapshot: null,
      };
    }

    const context: AppleConsumptionContext = { direction, phasing };
    const fatal = apple.isFatalApproach(context);
    if (fatal) {
      return {
        fatal: true,
        rewards: { growth: 0, bonusScore: 0 },
        worldPosition: null,
        changed: false,
        snapshot: apple.getSnapshot(),
      };
    }

    const rewards = apple.onConsume();
    const worldPosition = this.appleWorldPosition(apple);
    this.untrackApple(apple);
    this.syncRoomApples(roomId);

    return {
      fatal: false,
      rewards,
      worldPosition,
      changed: true,
      snapshot: null,
      typeId: apple.typeId,
      consumedSpawnId: apple.spawnId,
    };
  }

  clearApple(roomId: string): void {
    this.clearRoomApplesInternal(roomId);
  }

  clearAll(): void {
    this.apples.clear();
  }

  private appleWorldPosition(apple: AppleInstance): Vector2Like {
    const position = roomTileToWorld(apple.roomId, apple.position, this.grid);
    return { x: (position.x + 0.5) * this.grid.cell, y: (position.y + 0.5) * this.grid.cell };
  }

  private tryDirections(
    apple: AppleInstance,
    directions: Vector2Like[],
    context: AppleMoveContext,
  ): { from: string; to: string } | null {
    for (const dir of directions) {
      const candidate = resolveAppleMove(context, apple.roomId, apple.position, dir);
      if (!candidate) continue;
      const movement = this.applyMovement(apple, candidate.roomId, candidate.position, context);
      if (movement) return movement;
    }
    return null;
  }

  private applyMovement(
    apple: AppleInstance,
    roomId: string,
    position: Vector2Like,
    context: AppleMoveContext,
  ): { from: string; to: string } | null {
    if (!canOccupyAppleMoveTile(context, roomId, position)) return null;
    const fromRoom = apple.roomId;
    this.untrackApple(apple);
    if (fromRoom !== roomId) this.syncRoomApples(fromRoom);
    apple.relocate(roomId, position);
    this.trackApple(apple);
    this.syncRoomApples(roomId);
    return { from: fromRoom, to: apple.roomId };
  }

  private createMoveContext(apple: AppleInstance, snake: Vector2Like[]): AppleMoveContext {
    return {
      rng: this.rng,
      grid: this.grid,
      snake,
      currentRoom: this.world.getRoom(apple.roomId),
      getRoom: (roomId: string) => this.world.getRoom(roomId),
      isAppleOccupied: (roomId: string, position: Vector2Like) => {
        const occupant = this.findApple(roomId, position);
        if (!occupant) return false;
        if (occupant === apple) return false;
        return true;
      },
    };
  }

  private chooseAppleType(
    score: number,
    waterOnly = false,
    weatherContext?: WeatherAppleContext,
  ): AppleTypeConfig | null {
    const eligible = getEligibleAppleWeights(this.config, this.getSpecialStats(), {
      score,
      lifetimeScore: this.getLifetimeScore(),
      waterOnly,
    });

    if (eligible.length === 0) {
      return this.registry.getTypes().find((t) => t.id === 'normal') ?? null;
    }

    // Apply weather modifiers to apple weights
    const weatherModifiers = this.calculateWeatherModifiers(weatherContext);
    const modifiedEligible = eligible.map((entry) => {
      // Unfiltered apples (e.g. No Filter) ignore weather suppression,
      // bonus, and seasonal/seasonal-weather weight modifiers entirely.
      if (entry.type.spawn.unfiltered) {
        return { ...entry, weight: Math.max(0.01, entry.weight) };
      }
      let weight = entry.weight;
      if (weatherModifiers.suppressedApples.has(entry.type.id)) {
        weight *= 0.1;
      }
      if (weatherModifiers.bonusApples.has(entry.type.id)) {
        weight *= 3;
      }
      // Seasonal apple preferences
      if (weatherContext) {
        const { season, globalWeather } = weatherContext.atmosphere;
        const typeId = entry.type.id;
        // Spring: lavender, love apples favored
        if (season === 'spring' && (typeId === 'lavender' || typeId === 'love')) {
          weight *= 2;
        }
        // Summer: caffeinated, treat apples favored
        if (season === 'summer' && (typeId === 'caffeinated' || typeId === 'treat')) {
          weight *= 2;
        }
        // Autumn: mochi, yuzu apples favored
        if (season === 'autumn' && (typeId === 'mochi' || typeId === 'yuzu')) {
          weight *= 2;
        }
        // Winter: wasabi favored
        if (season === 'winter' && typeId === 'wasabi') {
          weight *= 2.5;
        }
        // Weather-specific bonuses
        if (globalWeather === 'rain' && (typeId === 'skittish' || typeId === 'koi')) {
          // Rain makes slippery apples more likely but harder to catch
          weight *= 1.5;
        }
        if (globalWeather === 'coldfront' && typeId === 'wasabi') {
          weight *= 2;
        }
        if (globalWeather === 'heatwave' && typeId === 'caffeinated') {
          weight *= 2;
        }
        if (globalWeather === 'fog' && typeId === 'caffeinated') {
          // Caffeinated apples help clear fog
          weight *= 1.5;
        }
      }
      return { ...entry, weight: Math.max(0.01, weight) };
    });

    const totalWeight = modifiedEligible.reduce((total, entry) => total + entry.weight, 0);
    if (totalWeight <= 0) {
      return modifiedEligible[0]?.type ?? null;
    }

    const choice = this.rng() * totalWeight;
    let cumulative = 0;
    for (const { type, weight } of modifiedEligible) {
      cumulative += weight;
      if (choice <= cumulative) {
        return type;
      }
    }
    return modifiedEligible[modifiedEligible.length - 1]?.type ?? null;
  }

  calculateWeatherModifiers(weatherContext?: WeatherAppleContext): WeatherSpawnModifiers {
    const defaultModifiers: WeatherSpawnModifiers = {
      spawnRateScalar: 1,
      decayRateScalar: 1,
      visibilityScalar: 1,
      bonusApples: new Set(),
      suppressedApples: new Set(),
    };

    if (!weatherContext) {
      return defaultModifiers;
    }

    const { season, globalWeather } = weatherContext.atmosphere;

    switch (globalWeather) {
      case 'rain':
        return {
          ...defaultModifiers,
          spawnRateScalar: 1,
          visibilityScalar: 0.95,
          bonusApples: new Set(['skittish', 'koi']),
        };
      case 'coldfront':
        return {
          ...defaultModifiers,
          spawnRateScalar: 0.8,
          visibilityScalar: 0.7,
          bonusApples: new Set(['wasabi']),
        };
      case 'fog':
        return {
          ...defaultModifiers,
          spawnRateScalar: 1,
          visibilityScalar: 0.6,
          bonusApples: new Set(['caffeinated']),
        };
      case 'storm':
        return {
          ...defaultModifiers,
          spawnRateScalar: 0.7,
          visibilityScalar: 0.75,
          suppressedApples: new Set(['caffeinated']),
        };
      case 'heatwave':
        return {
          ...defaultModifiers,
          spawnRateScalar: 1.5,
          decayRateScalar: 1.5,
          visibilityScalar: 0.9,
          bonusApples: new Set(['caffeinated', 'treat']),
        };
      case 'wind':
        return {
          ...defaultModifiers,
          spawnRateScalar: 1,
          visibilityScalar: 0.9,
          bonusApples: new Set(['skittish']),
        };
      default:
        // Seasonal defaults
        switch (season) {
          case 'spring':
            return { ...defaultModifiers, bonusApples: new Set(['lavender', 'love']) };
          case 'summer':
            return {
              ...defaultModifiers,
              spawnRateScalar: 1.1,
              bonusApples: new Set(['caffeinated', 'treat']),
            };
          case 'autumn':
            return {
              ...defaultModifiers,
              visibilityScalar: 0.9,
              bonusApples: new Set(['mochi', 'yuzu']),
            };
          case 'winter':
            return {
              ...defaultModifiers,
              spawnRateScalar: 0.85,
              visibilityScalar: 0.8,
              bonusApples: new Set(['wasabi']),
            };
          default:
            return defaultModifiers;
        }
    }
  }

  private collectSpawnOptions(
    roomId: string,
    layout: string[],
    snake: Vector2Like[],
  ): AppleSpawnOption[] {
    const options: AppleSpawnOption[] = [];
    const roomApples = this.getRoomApples(roomId);
    const room = this.world.getRoom(roomId);

    for (let y = 0; y < layout.length; y++) {
      const row = layout[y];
      for (let x = 0; x < row.length; x++) {
        const tile = row[x];
        if ((tile !== '.' && tile !== '~') || isChasmTile(room, x, y)) continue;
        // Avoid spawning on treasure chests
        if (this.world.hasTreasureAt(roomId, x, y)) continue;
        if (roomApples.some((apple) => apple.position.x === x && apple.position.y === y)) continue;
        const global = this.toGlobal(roomId, { x, y });
        if (this.isSnakeAtGlobal(snake, global.x, global.y)) continue;
        options.push({ x, y, tile });
      }
    }
    return options;
  }

  private toGlobal(roomId: string, position: Vector2Like): Vector2Like {
    return roomTileToWorld(roomId, position, this.grid);
  }

  private isSnakeAtGlobal(snake: Vector2Like[], x: number, y: number): boolean {
    return snake.some((segment) => segment.x === x && segment.y === y);
  }

  private getRoomApples(roomId: string): AppleInstance[] {
    return Array.from(this.apples.values()).filter((apple) => apple.roomId === roomId);
  }

  private findApple(roomId: string, position?: Vector2Like): AppleInstance | undefined {
    const apples = this.getRoomApples(roomId);
    if (!position) {
      return apples[0];
    }
    return apples.find(
      (apple) => apple.position.x === position.x && apple.position.y === position.y,
    );
  }

  private trackApple(apple: AppleInstance): void {
    apple.spawnId ??= ++this.nextAppleId;
    this.apples.set(`apple:${apple.spawnId}`, apple);
  }

  private untrackApple(apple: AppleInstance): void {
    for (const [key, candidate] of this.apples) {
      if (candidate === apple) {
        this.apples.delete(key);
        return;
      }
    }
  }

  private clearRoomApplesInternal(roomId: string): void {
    let changed = false;
    for (const [key, apple] of Array.from(this.apples.entries())) {
      if (apple.roomId === roomId) {
        this.apples.delete(key);
        changed = true;
      }
    }
    if (changed) {
      this.syncRoomApples(roomId);
    } else {
      this.world.setApple(roomId, undefined);
      this.world.getRoom(roomId).apples = undefined;
    }
  }

  private syncRoomApples(roomId: string): void {
    const positions = this.getRoomApples(roomId).map((apple) => ({ ...apple.position }));
    const primary = positions[0];
    this.world.setApple(roomId, primary);
    this.world.getRoom(roomId).apples = positions.length > 1 ? positions : undefined;
  }
}
