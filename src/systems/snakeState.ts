import {
  queueSnakeDirection,
  finishSnakeDirectionStep,
  type SnakeDirectionQueue,
} from './snakeDirectionQueue.js';
import type { GridConfig, SnakeConfig } from '../config/gameConfig.js';
import type { Vector2Like } from '../core/math.js';
import { addVectors } from '../core/math.js';
import type { BossManager } from './boss.js';
import {
  canPhaseThroughBody,
  canPhaseThroughWalls,
  canSwimWithoutBreath,
  getCollisionProtection,
} from './protection.js';
import type { RoomSnapshot } from '../world/types.js';
import { isSolidTile } from '../world/tiles.js';
import { getSafeZoneRules } from '../world/safeZones.js';
import { getDebugBus } from '../debug/debugRuntime.js';
import { parseCoordinateRoomId } from '../world/roomAddress.js';
import { physicalRoomNeighbor, roomTileToWorld } from '../world/roomTileMovement.js';
import { reciprocalPortal, resolveTraversalArrival } from '../world/traversalArrival.js';
import { connectionAt, type PortalReturn } from '../world/roomConnections.js';

export interface SnakeStepOutcome {
  status: 'alive' | 'dead';
  reason?:
    | 'wall'
    | 'self'
    | 'boss'
    | 'water'
    | 'shielded'
    | 'bullet'
    | 'temperature'
    | 'predator-collision';
  appleEaten?: boolean;
  traversal?: 'blocked' | 'transitioned';
  portalReturn?: PortalReturn;
}

export interface SnakeStepDependencies {
  getRoom(roomId: string): RoomSnapshot;
  ensureApple(roomId: string, snake: readonly Vector2Like[], score: number): void;
  prepareRoomForCollision?: (roomId: string) => void;
  isSolidCell?: (room: RoomSnapshot, x: number, y: number) => boolean;
  isTraversalBoundary?: (room: RoomSnapshot, x: number, y: number) => boolean;
  isArrivalOccupied?: (room: RoomSnapshot, position: Vector2Like) => boolean;
  resolveTraversal?: (room: RoomSnapshot, x: number, y: number) => SnakeStepOutcome['traversal'];
  getBossManager(): BossManager;
  skipSelfCollision?: boolean;
  onJasonDamage?: (bossId: string, defeated: boolean, scoreBonus: number) => void;
  onFreakTurkeyDamage?: (bossId: string, defeated: boolean, scoreBonus: number) => void;
}

export interface SnakeBodySnapshot {
  body: Vector2Like[];
  roomId: string;
  direction: Vector2Like;
}

export class SnakeState {
  readonly grid: GridConfig;
  readonly flags: Record<string, unknown> = {};

  private readonly config: SnakeConfig;
  private body: Vector2Like[] = [];
  private direction: Vector2Like;
  private nextDirection: Vector2Like;
  private bufferedDirection: Vector2Like | null = null;
  private scoreValue = 0;
  private teleportEnabled = false;
  private roomId: string;

  constructor(grid: GridConfig, snakeConfig: SnakeConfig, originRoomId: string) {
    this.grid = grid;
    this.config = snakeConfig;
    this.direction = { ...snakeConfig.initialDirection };
    this.nextDirection = { ...snakeConfig.initialDirection };
    this.roomId = originRoomId;
    this.reset(originRoomId);
  }

  reset(originRoomId: string): void {
    this.body = this.config.initialBody.map((segment) => ({ x: segment.x, y: segment.y }));
    this.direction = { ...this.config.initialDirection };
    this.nextDirection = { ...this.config.initialDirection };
    this.bufferedDirection = null;
    this.scoreValue = 0;
    this.teleportEnabled = false;
    this.roomId = originRoomId;
    for (const key of Object.keys(this.flags)) {
      delete this.flags[key];
    }
  }

  get bodySegments(): readonly Vector2Like[] {
    return this.body;
  }

  get head(): Vector2Like {
    return this.body[0];
  }

  get score(): number {
    return this.scoreValue;
  }

  set score(value: number) {
    this.scoreValue = value;
  }

  addScore(amount: number): void {
    this.scoreValue += amount;
  }

  get currentRoomId(): string {
    return this.roomId;
  }

  set currentRoomId(value: string) {
    this.roomId = value;
  }

  get directionVector(): Vector2Like {
    return this.direction;
  }

  get nextDirectionVector(): Vector2Like {
    return this.nextDirection;
  }

  get directionQueue(): SnakeDirectionQueue {
    return {
      direction: { ...this.direction },
      nextDirection: { ...this.nextDirection },
      bufferedDirection: this.bufferedDirection ? { ...this.bufferedDirection } : null,
    };
  }

  createBodySnapshot(): SnakeBodySnapshot {
    return {
      body: this.body.map((segment) => ({ x: segment.x, y: segment.y })),
      roomId: this.roomId,
      direction: { ...this.direction },
    };
  }

  restoreBodySnapshot(snapshot: SnakeBodySnapshot): void {
    this.body = snapshot.body.map((segment) => ({ x: segment.x, y: segment.y }));
    this.roomId = snapshot.roomId;
    this.direction = { ...snapshot.direction };
    this.nextDirection = { ...snapshot.direction };
    this.bufferedDirection = null;
    const currentHead = this.body[0];
    if (currentHead) {
      this.flags['internal.currentHead'] = { x: currentHead.x, y: currentHead.y };
    }
  }

  commitManeuverBody(
    body: readonly Vector2Like[],
    direction: Vector2Like,
    roomId = this.roomId,
  ): void {
    if (body.length === 0) {
      return;
    }
    this.body = body.map((segment) => ({ x: segment.x, y: segment.y }));
    this.roomId = roomId;
    this.direction = { ...direction };
    this.nextDirection = { ...direction };
    this.bufferedDirection = null;
    this.flags['internal.currentHead'] = { ...this.body[0] };
    delete this.flags['internal.lastRemovedTail'];
    delete this.flags['internal.previousSnapshot'];
  }

  commitQueuedDirectionWithoutMoving(): void {
    this.direction = { ...this.nextDirection };
    const queue = this.directionQueue;
    finishSnakeDirectionStep(queue);
    this.nextDirection = queue.nextDirection;
    this.bufferedDirection = queue.bufferedDirection;
  }

  setDirection(x: number, y: number): void {
    if (Number(this.flags['traversal.exitDirectionLockTicks'] ?? 0) > 0) {
      getDebugBus()?.emit({
        type: 'input.action_rejected',
        category: 'input',
        verbosity: 'verbose',
        roomId: this.roomId,
        data: {
          action: 'direction.change',
          source: 'snake-state',
          requestedDirection: { x, y },
          reason: 'exit-direction-lock',
          cooldownRemainingTicks: Number(this.flags['traversal.exitDirectionLockTicks'] ?? 0),
        },
      });
      return;
    }
    const queue = this.directionQueue;
    const previousDirection =
      queue.nextDirection.x === queue.direction.x && queue.nextDirection.y === queue.direction.y
        ? queue.direction
        : queue.nextDirection;
    if (!queueSnakeDirection(queue, { x, y })) {
      if (x === -this.nextDirection.x && y === -this.nextDirection.y)
        getDebugBus()?.emit({
          type: 'input.action_rejected',
          category: 'input',
          verbosity: 'verbose',
          roomId: this.roomId,
          data: {
            action: 'direction.change',
            source: 'snake-state',
            requestedDirection: { x, y },
            reason: 'opposite-direction',
            currentDirection: this.direction,
            nextDirection: this.nextDirection,
          },
        });
      return;
    }
    this.nextDirection = queue.nextDirection;
    this.bufferedDirection = queue.bufferedDirection;
    getDebugBus()?.emit({
      type: 'snake.direction_changed',
      category: 'snake',
      verbosity: 'normal',
      roomId: this.roomId,
      data: {
        previousDirection,
        nextDirection: { x, y },
        roomId: this.roomId,
        source: queue.bufferedDirection ? 'input-buffer' : 'input',
      },
    });
  }

  forceDirection(x: number, y: number): void {
    if (Number(this.flags['traversal.exitDirectionLockTicks'] ?? 0) > 0) {
      return;
    }
    const candidate = { x, y };
    if (candidate.x === 0 && candidate.y === 0) {
      return;
    }
    this.direction = { ...candidate };
    this.nextDirection = { ...candidate };
    this.bufferedDirection = null;
  }

  enableTeleport(flag: boolean): void {
    this.teleportEnabled = flag;
  }

  get teleport(): boolean {
    return this.teleportEnabled;
  }

  grow(extraSegments: number): void {
    if (extraSegments <= 0) {
      return;
    }
    const tail = this.body[this.body.length - 1];
    if (!tail) {
      return;
    }
    const previousLength = this.body.length;
    for (let i = 0; i < extraSegments; i++) {
      this.body.push({ x: tail.x, y: tail.y });
    }
    getDebugBus()?.emit({
      type: 'snake.length_changed',
      category: 'snake',
      verbosity: 'normal',
      roomId: this.roomId,
      data: {
        previousLength,
        newLength: this.body.length,
        delta: this.body.length - previousLength,
        roomId: this.roomId,
        reason: 'grow',
      },
    });
  }

  keepHeadOnly(): void {
    const head = this.body[0];
    this.body = head ? [{ x: head.x, y: head.y }] : [];
  }

  shrinkTail(segments: number): boolean {
    const amount = Math.max(0, Math.floor(segments));
    if (amount <= 0) {
      return true;
    }
    if (this.body.length - amount < 2) {
      return false;
    }
    const previousLength = this.body.length;
    this.body.splice(Math.max(1, this.body.length - amount), amount);
    getDebugBus()?.emit({
      type: 'snake.length_changed',
      category: 'snake',
      verbosity: 'normal',
      roomId: this.roomId,
      data: {
        previousLength,
        newLength: this.body.length,
        delta: this.body.length - previousLength,
        roomId: this.roomId,
        reason: 'shrink-tail',
      },
    });
    return true;
  }

  step(deps: SnakeStepDependencies): SnakeStepOutcome {
    const previousSnapshot = {
      body: this.body.map((segment) => ({ x: segment.x, y: segment.y })),
      roomId: this.roomId,
      direction: { ...this.direction },
      nextDirection: { ...this.nextDirection },
      bufferedDirection: this.bufferedDirection ? { ...this.bufferedDirection } : null,
    };
    this.flags['internal.previousSnapshot'] = previousSnapshot;
    this.repairInvalidBodyPosition();

    const bossManager = deps.getBossManager();
    const protection = getCollisionProtection(this.flags);
    const cheatImmortal = protection.cheatImmortal;
    const currentHeadBeforeMove = this.body[0];
    const pullDirection = currentHeadBeforeMove
      ? bossManager.getPullFor(currentHeadBeforeMove, this.roomId)
      : null;

    if (pullDirection) {
      this.direction = pullDirection;
    } else {
      this.direction = { ...this.nextDirection };
    }

    const currentRoom = deps.getRoom(this.roomId);
    const safeZoneRules = this.getSafeZoneRules(currentRoom, currentHeadBeforeMove);

    // If we're in a safe zone, gently steer away from walls instead of dying
    if (safeZoneRules?.steerAwayFromWalls && !cheatImmortal) {
      const tryDirs = [
        this.direction,
        { x: -this.direction.y, y: this.direction.x }, // left
        { x: this.direction.y, y: -this.direction.x }, // right
        { x: -this.direction.x, y: -this.direction.y }, // reverse
      ];
      const head0 = this.body[0];
      const isBlocked = (dir: Vector2Like): boolean => {
        const candidate = addVectors(head0, dir);
        const [roomX, roomY] = this.parseRoomCoordinates(this.roomId);
        const localX = candidate.x - roomX * this.grid.cols;
        const localY = candidate.y - roomY * this.grid.rows;
        // Allow leaving the room freely; only block on solid wall tiles
        if (localX < 0 || localY < 0 || localX >= this.grid.cols || localY >= this.grid.rows)
          return false;
        const tile = currentRoom.layout[localY]?.[localX];
        if (!tile) return true;
        if (deps.isTraversalBoundary?.(currentRoom, localX, localY)) return false;
        if (deps.isSolidCell?.(currentRoom, localX, localY) ?? isSolidTile(tile)) return true;
        // Avoid stepping into own body if possible
        return this.body.some((seg) => seg.x === candidate.x && seg.y === candidate.y);
      };
      if (isBlocked(this.direction)) {
        for (let i = 1; i < tryDirs.length; i++) {
          if (!isBlocked(tryDirs[i])) {
            this.direction = { ...tryDirs[i] };
            this.nextDirection = { ...tryDirs[i] };
            break;
          }
        }
      }
    }

    const previousHead = currentHeadBeforeMove;
    if (previousHead) {
      this.flags['internal.previousHead'] = { x: previousHead.x, y: previousHead.y };
    } else {
      delete this.flags['internal.previousHead'];
    }
    delete this.flags['internal.lastRemovedTail'];
    delete this.flags['internal.lastSelfCollision'];
    delete this.flags['ui.swimSplash'];
    delete this.flags['geometry.wallEaten'];
    delete this.flags['geometry.terraShieldTriggered'];

    let head = this.applyDisorientationDrift(addVectors(this.body[0], this.direction));

    let roomChanged = false;
    let verticalRoomChanged = false;
    let portalTransition = false;

    const [roomX, roomY, roomZ = 0] = this.parseRoomCoordinates(this.roomId);
    let localHeadX = head.x - roomX * this.grid.cols;
    let localHeadY = head.y - roomY * this.grid.rows;
    const boundaryMode = currentRoom.cave?.boundaryMode ?? currentRoom.layer?.boundaryMode;
    if (boundaryMode) {
      if (boundaryMode === 'wrap') {
        localHeadX = (localHeadX + this.grid.cols) % this.grid.cols;
        localHeadY = (localHeadY + this.grid.rows) % this.grid.rows;
        head = { x: localHeadX, y: localHeadY };
      } else if (
        localHeadX < 0 ||
        localHeadY < 0 ||
        localHeadX >= this.grid.cols ||
        localHeadY >= this.grid.rows
      ) {
        const dx = Math.floor(localHeadX / this.grid.cols);
        const dy = Math.floor(localHeadY / this.grid.rows);
        const next = physicalRoomNeighbor(this.roomId, dx, dy);
        if (!next) {
          this.markDeathPosition(head, this.roomId, { x: localHeadX, y: localHeadY }, '#');
          return { status: 'dead', reason: 'wall' };
        }
        localHeadX -= dx * this.grid.cols;
        localHeadY -= dy * this.grid.rows;
        head = { x: localHeadX, y: localHeadY };
        this.roomId = next;
        roomChanged = true;
        portalTransition = true;
      }
    }
    // A failed entrance must never commit a head or tail movement.
    const traversal = portalTransition
      ? undefined
      : deps.resolveTraversal?.(currentRoom, localHeadX, localHeadY);
    if (traversal) {
      if (traversal === 'blocked') this.commitQueuedDirectionWithoutMoving();
      return { status: 'alive', appleEaten: false, traversal };
    }
    const portal =
      currentRoom.layer || portalTransition
        ? undefined
        : connectionAt(currentRoom, { x: localHeadX, y: localHeadY }, 'portal');
    if (portal?.kind === 'portal') {
      const sourceAddress = parseCoordinateRoomId(this.roomId);
      const destinationAddress = parseCoordinateRoomId(portal.destinationRoomId);
      verticalRoomChanged = Boolean(
        sourceAddress && destinationAddress && sourceAddress.z !== destinationAddress.z,
      );
      const destination = deps.getRoom(portal.destinationRoomId);
      deps.prepareRoomForCollision?.(destination.id);
      const desired = portal.arrival;
      const canClearTerrain = (position: Vector2Like) =>
        verticalRoomChanged &&
        Math.abs(position.x - desired.x) <= 1 &&
        Math.abs(position.y - desired.y) <= 1 &&
        destination.layout[position.y]?.[position.x] === '#';
      const arrival = resolveTraversalArrival({
        room: destination,
        position: desired,
        direction: this.direction,
        returnConnection: reciprocalPortal(destination, currentRoom.id, desired),
        radius: 2,
        allowConnectionLanding: verticalRoomChanged,
        canClearTerrain,
        isBlocked: (position) =>
          Boolean(deps.isArrivalOccupied?.(destination, position)) ||
          (!canClearTerrain(position) &&
            Boolean(deps.isSolidCell?.(destination, position.x, position.y))),
      });
      if (!arrival) {
        this.commitQueuedDirectionWithoutMoving();
        return { status: 'alive', appleEaten: false, traversal: 'blocked' };
      }
      head = roomTileToWorld(destination.id, arrival.position, this.grid);
      this.direction = arrival.direction;
      this.nextDirection = arrival.direction;
      this.bufferedDirection = null;
      this.roomId = portal.destinationRoomId;
      roomChanged = true;
      portalTransition = true;
    }

    const coordinateRoom = this.isCoordinateRoomId(this.roomId);
    const newRoomX = Math.floor(head.x / this.grid.cols);
    const newRoomY = Math.floor(head.y / this.grid.rows);
    if (
      !portalTransition &&
      !currentRoom.cave &&
      !currentRoom.layer &&
      coordinateRoom &&
      (newRoomX !== roomX || newRoomY !== roomY)
    ) {
      this.roomId = `${newRoomX},${newRoomY},${roomZ}`;
      roomChanged = true;
    }

    if (roomChanged) {
      deps.ensureApple(this.roomId, portalTransition ? [head] : this.body, this.scoreValue);
      deps.prepareRoomForCollision?.(this.roomId);
    }

    const finalizedRoom = deps.getRoom(this.roomId);
    const finalizedOrigin = this.getRoomWorldOrigin(this.roomId);
    const baseRoomX = finalizedRoom.cave || finalizedRoom.layer ? 0 : finalizedOrigin.x;
    const baseRoomY = finalizedRoom.cave || finalizedRoom.layer ? 0 : finalizedOrigin.y;
    const finalLocalHeadX = head.x - baseRoomX;
    const finalLocalHeadY = head.y - baseRoomY;

    if (verticalRoomChanged) {
      this.clearLandingZone(finalizedRoom, finalLocalHeadX, finalLocalHeadY);
    }

    const tile = finalizedRoom.layout[finalLocalHeadY]?.[finalLocalHeadX];
    const invulnTicks = Math.max(protection.invulnerabilityTicks, protection.phaseTicks);
    const wallInvulnerable = canPhaseThroughWalls(this.flags, safeZoneRules?.phaseThroughWalls);
    if (deps.isSolidCell?.(finalizedRoom, finalLocalHeadX, finalLocalHeadY) ?? isSolidTile(tile)) {
      if (wallInvulnerable) {
        // Invulnerability lets us phase through the wall.
      } else if (this.flags['equipment.wallSmiteEnabled']) {
        const row = finalizedRoom.layout[finalLocalHeadY];
        if (row) {
          finalizedRoom.layout[finalLocalHeadY] =
            row.slice(0, finalLocalHeadX) + '.' + row.slice(finalLocalHeadX + 1);
        }
        this.flags['equipment.wallSmiteEnabled'] = undefined;
        this.flags['achievement.jadeKatanaWallSmite'] = { roomId: this.roomId };
      } else if (this.tryConsumeWall(finalizedRoom, finalLocalHeadX, finalLocalHeadY, head)) {
        this.flags['geometry.wallEaten'] = { x: head.x, y: head.y, roomId: this.roomId };
      } else {
        this.markDeathPosition(head, this.roomId, { x: finalLocalHeadX, y: finalLocalHeadY }, tile);
        return { status: 'dead', reason: 'wall' };
      }
    }
    // Masonry blocks ('%') are the snake's own temporary walls — always passable.
    if (tile === '%') {
      // Snake passes through its own masonry blocks without dying or eating them.
    }
    const swimming = canSwimWithoutBreath(this.flags);
    const buoyancyCapacity = Math.max(1, Number(this.flags['traversal.buoyancyCapacity'] ?? 3));
    const buoyancyRemaining = Math.max(
      0,
      Number(this.flags['traversal.buoyancyRemaining'] ?? buoyancyCapacity),
    );
    if (tile === '~' && !swimming && buoyancyRemaining <= 0) {
      this.markDeathPosition(head, this.roomId, { x: finalLocalHeadX, y: finalLocalHeadY }, tile);
      return { status: 'dead', reason: 'water' };
    }
    if (tile === '~') {
      this.flags['ui.swimSplash'] = {
        x: head.x,
        y: head.y,
        roomId: this.roomId,
        localX: finalLocalHeadX,
        localY: finalLocalHeadY,
      };
      if (swimming) {
        delete this.flags['ui.drowning'];
      } else {
        const remaining = Math.max(0, buoyancyRemaining - 1);
        this.flags['traversal.buoyancyRemaining'] = remaining;
        this.flags['ui.drowning'] = {
          remaining,
          total: buoyancyCapacity,
          ratio: remaining / buoyancyCapacity,
        };
      }
    } else {
      this.flags['traversal.buoyancyRemaining'] = buoyancyCapacity;
      delete this.flags['ui.drowning'];
    }

    const appleEaten = Boolean(
      (finalizedRoom.apple &&
        finalizedRoom.apple.x === finalLocalHeadX &&
        finalizedRoom.apple.y === finalLocalHeadY) ||
      finalizedRoom.apples?.some(
        (apple) => apple.x === finalLocalHeadX && apple.y === finalLocalHeadY,
      ),
    );
    const bodyForSelfCollision = appleEaten ? this.body : this.getBodyWithoutMovingTail();
    const koiFlowActive = this.isKoiFlowActive();
    // Portal arrivals replace the old-room body below. Identical local
    // coordinates in different chambers are not a self-collision.
    const selfCollisionIndex =
      verticalRoomChanged || portalTransition
        ? -1
        : deps.skipSelfCollision
          ? -1
          : bodyForSelfCollision.findIndex(
              (segment) => segment.x === head.x && segment.y === head.y,
            );
    if (selfCollisionIndex !== -1 && !koiFlowActive) {
      if (canPhaseThroughBody(this.flags)) {
        // Immortal and invulnerability states phase through the body instead of slicing or dying.
      } else if (this.resolveSelfCollision(head)) {
        this.sliceSnakeAtIndex(selfCollisionIndex);
      } else {
        const collidedSegment = bodyForSelfCollision[selfCollisionIndex];
        this.flags['internal.lastSelfCollision'] = {
          index: selfCollisionIndex,
          segment: collidedSegment ? { x: collidedSegment.x, y: collidedSegment.y } : undefined,
          checkedBodyLength: bodyForSelfCollision.length,
          fullBodyLength: this.body.length,
          appleEaten,
          body: this.body.map((segment) => ({ x: segment.x, y: segment.y })),
        };
        this.markDeathPosition(head, this.roomId, { x: finalLocalHeadX, y: finalLocalHeadY }, tile);
        return { status: 'dead', reason: 'self' };
      }
    }

    const vulnerablePhaseBoss =
      bossManager.getVulnerablePhaseBossNearby(head, this.roomId, 'jason-statham') ??
      bossManager.getVulnerablePhaseBossNearby(head, this.roomId, 'freak-turkey');
    const collidedBoss = vulnerablePhaseBoss ?? bossManager.getBossAtPosition(head, this.roomId);
    if (collidedBoss && invulnTicks <= 0 && !cheatImmortal) {
      const smite = Number(this.flags['powerup.smiteTicks'] ?? 0);
      if (smite > 0) {
        // Kill the boss we collided with instead of dying
        bossManager.killBossAtPosition(head, this.roomId);
        this.flags['internal.killedByBossKind'] = undefined;
        this.flags['internal.killedByBossName'] = undefined;
        this.flags['ui.bossSmite'] = {
          x: head.x,
          y: head.y,
          roomId: this.getRoomIdForPosition(head),
        };
      } else if (
        collidedBoss.kind === 'jason-statham' &&
        collidedBoss.jasonPhase === 'vulnerable'
      ) {
        // Jason is vulnerable: damage him instead of dying
        const defeated = bossManager.takeJasonDamage(collidedBoss.id, 12);
        const scoreBonus = defeated ? collidedBoss.maxHealth * 10 : 0;
        this.flags['internal.killedByBossKind'] = collidedBoss.kind;
        this.flags['internal.killedByBossName'] = collidedBoss.name;
        deps.onJasonDamage?.(collidedBoss.id, defeated, scoreBonus);
      } else if (
        collidedBoss.kind === 'freak-turkey' &&
        collidedBoss.turkeyPhase === 'vulnerable'
      ) {
        // Freak Turkey is stuffed and tired, vulnerable: damage it instead of dying
        const defeated = bossManager.takeFreakTurkeyDamage(collidedBoss.id, 12);
        const scoreBonus = defeated ? collidedBoss.maxHealth * 10 : 0;
        this.flags['internal.killedByBossKind'] = collidedBoss.kind;
        this.flags['internal.killedByBossName'] = collidedBoss.name;
        deps.onFreakTurkeyDamage?.(collidedBoss.id, defeated, scoreBonus);
      } else {
        this.flags['internal.killedByBossKind'] = collidedBoss.kind;
        this.flags['internal.killedByBossName'] = collidedBoss.name;
        this.markDeathPosition(head, this.roomId, { x: finalLocalHeadX, y: finalLocalHeadY }, tile);
        return { status: 'dead', reason: 'boss' };
      }
    }

    this.body.unshift({ x: head.x, y: head.y });
    this.flags['internal.currentHead'] = { x: head.x, y: head.y };

    if (!appleEaten) {
      const removed = this.body.pop();
      if (removed) {
        const tailRoomX = Math.floor(removed.x / this.grid.cols);
        const tailRoomY = Math.floor(removed.y / this.grid.rows);
        const [, , roomZ = 0] = this.parseRoomCoordinates(this.roomId);
        this.flags['internal.lastRemovedTail'] = {
          x: removed.x,
          y: removed.y,
          roomId: !this.isCoordinateRoomId(this.roomId)
            ? this.roomId
            : `${tailRoomX},${tailRoomY},${roomZ}`,
        };
      } else {
        delete this.flags['internal.lastRemovedTail'];
      }
    } else {
      delete this.flags['internal.lastRemovedTail'];
    }

    if (verticalRoomChanged || portalTransition) {
      this.body = this.body.map(() => ({ x: head.x, y: head.y }));
      delete this.flags['internal.lastRemovedTail'];
    }

    const queue = this.directionQueue;
    finishSnakeDirectionStep(queue);
    this.nextDirection = queue.nextDirection;
    this.bufferedDirection = queue.bufferedDirection;

    const exitDirectionLockTicks = Number(this.flags['traversal.exitDirectionLockTicks'] ?? 0);
    if (exitDirectionLockTicks > 0) {
      this.flags['traversal.exitDirectionLockTicks'] = exitDirectionLockTicks - 1;
    }

    const sourceHead = previousSnapshot.body[0];
    const portalReturn =
      portal?.kind === 'portal' && sourceHead && previousSnapshot.roomId !== this.roomId
        ? {
            sourceRoomId: previousSnapshot.roomId,
            destinationRoomId: this.roomId,
            position: {
              x: sourceHead.x - roomX * this.grid.cols,
              y: sourceHead.y - roomY * this.grid.rows,
            },
            direction: {
              x: sourceHead.x - roomX * this.grid.cols - portal.from.x,
              y: sourceHead.y - roomY * this.grid.rows - portal.from.y,
            },
          }
        : undefined;
    return { status: 'alive', appleEaten, portalReturn };
  }

  private markDeathPosition(
    worldPosition: Vector2Like,
    roomId: string,
    localPosition: Vector2Like,
    tile?: string,
  ): void {
    this.flags['internal.lastDeathPosition'] = {
      world: { x: worldPosition.x, y: worldPosition.y },
      local: { x: localPosition.x, y: localPosition.y },
      roomId,
      tile,
      direction: { ...this.direction },
    };
  }

  private getSafeZoneRules(room: RoomSnapshot, head?: Vector2Like) {
    if (!head) {
      return getSafeZoneRules(room);
    }
    const [roomX, roomY] = this.parseRoomCoordinates(this.roomId);
    const localX = head.x - roomX * this.grid.cols;
    const localY = head.y - roomY * this.grid.rows;
    if (localX < 0 || localY < 0 || localX >= this.grid.cols || localY >= this.grid.rows) {
      return null;
    }
    return getSafeZoneRules(room, { x: localX, y: localY });
  }
  restorePreviousSnapshot(): void {
    const snapshot = this.flags['internal.previousSnapshot'] as
      | {
          body: Vector2Like[];
          roomId: string;
          direction: Vector2Like;
          nextDirection: Vector2Like;
          bufferedDirection: Vector2Like | null;
        }
      | undefined;
    if (!snapshot) {
      return;
    }
    this.body = snapshot.body.map((segment) => ({ x: segment.x, y: segment.y }));
    this.roomId = snapshot.roomId;
    this.direction = { ...snapshot.direction };
    this.nextDirection = { ...snapshot.direction };
    this.bufferedDirection = null;
    const currentHead = this.body[0];
    if (currentHead) {
      this.flags['internal.currentHead'] = { x: currentHead.x, y: currentHead.y };
    }
    delete this.flags['internal.previousSnapshot'];
  }

  restoreFromSave(
    body: Vector2Like[],
    direction: Vector2Like,
    roomId: string,
    length: number,
  ): void {
    this.body = body.map((segment) => ({ x: segment.x, y: segment.y }));
    this.direction = { ...direction };
    this.nextDirection = { ...direction };
    this.bufferedDirection = null;
    this.roomId = roomId;

    // Ensure the snake length is correct
    while (this.body.length < length) {
      const tail = this.body[this.body.length - 1];
      if (tail) {
        this.body.push({ x: tail.x, y: tail.y });
      }
    }

    const currentHead = this.body[0];
    if (currentHead) {
      this.flags['internal.currentHead'] = { x: currentHead.x, y: currentHead.y };
    }
  }

  restoreDirectionQueue(queue: SnakeDirectionQueue): void {
    this.direction = { ...queue.direction };
    this.nextDirection = { ...queue.nextDirection };
    this.bufferedDirection = queue.bufferedDirection ? { ...queue.bufferedDirection } : null;
  }

  teleportTo(
    roomId: string,
    localPosition: Vector2Like,
    direction: Vector2Like = this.direction,
  ): void {
    const origin = this.getRoomWorldOrigin(roomId);
    const world = {
      x: origin.x + localPosition.x,
      y: origin.y + localPosition.y,
    };
    this.body = this.body.map(() => ({ ...world }));
    this.roomId = roomId;
    this.direction = { ...direction };
    this.nextDirection = { ...direction };
    this.bufferedDirection = null;
    this.flags['internal.currentHead'] = { ...world };
    delete this.flags['internal.lastRemovedTail'];
  }

  private resolveSelfCollision(head: Vector2Like): boolean {
    return this.tryConsumeSelfCollision(head);
  }

  private applyDisorientationDrift(head: Vector2Like): Vector2Like {
    const ticks = Number(this.flags['status.disorientedTicks'] ?? 0);
    if (ticks <= 0) {
      this.flags['status.disorientedStep'] = undefined;
      return head;
    }
    const step = Number(this.flags['status.disorientedStep'] ?? 0) + 1;
    this.flags['status.disorientedStep'] = step;
    const interval = Number(this.flags['status.disorientedDriftInterval'] ?? 5);
    if (step % Math.max(2, interval) !== 0) {
      return head;
    }
    const left = { x: -this.direction.y, y: this.direction.x };
    const right = { x: this.direction.y, y: -this.direction.x };
    const stumble = Math.floor(step / 7) % 2 === 0 ? left : right;
    if (stumble.x === 0 && stumble.y === 0) {
      return head;
    }
    return { x: head.x + stumble.x, y: head.y + stumble.y };
  }

  /**
   * Body checked for self-collision on a step that does not grow.
   *
   * Exactly one tail segment is popped per step, so only that final segment
   * moves away and may be entered. Stacked tail segments left over from
   * growth (or save padding) all remain in place and must still count.
   */
  private getBodyWithoutMovingTail(): Vector2Like[] {
    return this.body.slice(0, -1);
  }

  private sliceSnakeAtIndex(index: number): void {
    if (index <= 0) {
      return;
    }
    this.body.splice(index);
  }

  private tryConsumeSelfCollision(head: Vector2Like): boolean {
    const state = this.flags['fortitude.hardened'] as { charges?: number } | undefined;
    const charges = state?.charges ?? 0;
    if (charges <= 0) {
      return false;
    }
    const next = Math.max(0, charges - 1);
    this.flags['fortitude.hardened'] = { ...state, charges: next };
    this.flags['fortitude.hardenedTriggered'] = {
      x: head.x,
      y: head.y,
      roomId: this.getRoomIdForPosition(head),
    };
    this.flags['ui.hardenedScales'] = {
      message: 'HARDENED SCALES - collision blocked; shed tail.',
    };
    return true;
  }

  private getRoomIdForPosition(position: Vector2Like): string {
    if (!this.isCoordinateRoomId(this.roomId)) {
      return this.roomId;
    }
    const roomX = Math.floor(position.x / this.grid.cols);
    const roomY = Math.floor(position.y / this.grid.rows);
    const [, , roomZ = 0] = this.parseRoomCoordinates(this.roomId);
    return `${roomX},${roomY},${roomZ}`;
  }

  private tryConsumeWall(
    room: RoomSnapshot,
    localX: number,
    localY: number,
    head: Vector2Like,
  ): boolean {
    void head;
    const canEatWalls = Boolean(this.flags['geometry.canEatWalls']);
    const shieldState = this.flags['geometry.terraShield'] as
      | { charges: number; max?: number; recharge?: number }
      | undefined;
    const traversalShield = this.flags['traversal.ghostShield'] as { charges?: number } | undefined;

    let usingShield = false;

    if (!canEatWalls) {
      const traversalCharges = traversalShield?.charges ?? 0;
      if (traversalCharges > 0) {
        const nextTraversal = {
          ...traversalShield,
          charges: Math.max(0, traversalCharges - 1),
        };
        this.flags['traversal.ghostShield'] = nextTraversal;
        const [roomX, roomY] = this.parseRoomCoordinates(this.roomId);
        const worldX = roomX * this.grid.cols + localX;
        const worldY = roomY * this.grid.rows + localY;
        this.flags['traversal.ghostShieldTriggered'] = {
          x: worldX,
          y: worldY,
          roomId: this.roomId,
        };
        usingShield = true;
      } else {
        const charges = shieldState?.charges ?? 0;
        if (charges <= 0) {
          return false;
        }
        const max = shieldState?.max ?? charges;
        const nextShield = {
          charges: Math.max(0, charges - 1),
          max,
          recharge: shieldState?.recharge,
        };
        this.flags['geometry.terraShield'] = nextShield;
        const [roomX, roomY] = this.parseRoomCoordinates(this.roomId);
        const worldX = roomX * this.grid.cols + localX;
        const worldY = roomY * this.grid.rows + localY;
        this.flags['geometry.terraShieldTriggered'] = { x: worldX, y: worldY, roomId: this.roomId };
        usingShield = true;
      }
    }

    this.clearWallTile(room, localX, localY);
    return canEatWalls || usingShield;
  }

  private clearWallTile(room: RoomSnapshot, localX: number, localY: number): void {
    const row = room.layout[localY];
    if (!row || row[localX] === undefined) {
      return;
    }
    if (row[localX] === '#') {
      room.layout[localY] = row.substring(0, localX) + '.' + row.substring(localX + 1);
    }
    if (room.apple && room.apple.x === localX && room.apple.y === localY) {
      delete room.apple;
    }
  }

  private clearLandingZone(room: RoomSnapshot, centerX: number, centerY: number): void {
    for (let y = centerY - 1; y <= centerY + 1; y += 1) {
      for (let x = centerX - 1; x <= centerX + 1; x += 1) {
        if (x < 0 || y < 0 || x >= this.grid.cols || y >= this.grid.rows) {
          continue;
        }
        if (room.layout[y]?.[x] === '#') this.clearWallTile(room, x, y);
      }
    }
  }

  private isKoiFlowActive(): boolean {
    const endMs = Number(this.flags['jadePeak.koiFlowEnd'] ?? 0);
    if (endMs <= 0) return false;
    const nowMs = Number(this.flags['timeMs'] ?? 0);
    return nowMs < endMs;
  }

  private parseRoomCoordinates(roomId: string): [number, number, number] {
    const parsed = parseCoordinateRoomId(roomId);
    return parsed ? [parsed.x, parsed.y, parsed.z] : [0, 0, 0];
  }

  private getRoomWorldOrigin(roomId: string): Vector2Like {
    return roomTileToWorld(roomId, { x: 0, y: 0 }, this.grid);
  }

  private repairInvalidBodyPosition(): void {
    const head = this.body[0];
    if (head && Number.isFinite(head.x) && Number.isFinite(head.y)) {
      return;
    }
    const origin = this.getRoomWorldOrigin(this.roomId);
    const repaired = {
      x: origin.x + Math.floor(this.grid.cols / 2),
      y: origin.y + Math.floor(this.grid.rows / 2),
    };
    this.body = this.body.length > 0 ? this.body.map(() => ({ ...repaired })) : [{ ...repaired }];
    this.flags['internal.currentHead'] = { ...repaired };
    this.flags['internal.repairedInvalidSnakePosition'] = {
      roomId: this.roomId,
      x: repaired.x,
      y: repaired.y,
    };
  }

  private isCoordinateRoomId(roomId: string): boolean {
    return parseCoordinateRoomId(roomId) !== null;
  }
}
