import { StepBudget } from '../input/manualPace.js';
import { drainAchievementEvents, evaluateHostedAchievements } from './AuthoritativeAchievements.js';
import type { AchievementEvent } from '../achievements/achievementTypes.js';
import type { WorldWork } from '../world/WorldWork.js';
import { parseCoordinateRoomId } from '../world/roomAddress.js';
import type { DiagnosticSink, SessionDiagnostic } from './SessionDiagnostic.js';
import { MovementTurnAuthority, TURN_COMMIT_GRACE_MS } from './MovementTurnAuthority.js';
import type { MovementUpdate, MovementPlayer } from './MovementUpdate.js';
import { AuthoritativeDeaths } from './AuthoritativeDeaths.js';
import { AuthoritativeCharacterCreation } from './AuthoritativeCharacterCreation.js';
import { isPlayerInWorld } from '../players/playerLifecycle.js';
import { copyGameCheckpoint } from './HostedCheckpoint.js';
import {
  CONNECTION_RECOVERY_MS,
  MOVEMENT_GRACE_MS,
  MAX_PREDICTED_STEPS,
  MAX_CONNECTED_MOVEMENT_LEAD_MS,
  isMovementReplay,
  type MovementReplay,
} from './MovementResume.js';
import { MemorySaveStore } from '../storage/MemorySaveStore.js';
import {
  describeActionOutcome,
  isGameplayFeedbackKey,
  type ActionOutcome,
} from './GameplayOutcome.js';
import type { ChoiceWithMods, GameSaveData } from '../game/saveTypes.js';
import type { SnakeGame, StepResult } from '../game/snakeGame.js';
import type { PlayerId, PlayerRuntime } from '../players/playerTypes.js';
import type { Boss } from '../systems/boss.js';
import type { SaveStore } from '../storage/SaveStore.js';
import type { ClientCommand, CommandResult } from './ClientCommand.js';
import { isInteractionCommand } from './ClientCommand.js';
import { isSceneActionCommand, type PlayerInteraction } from './SceneActionCommand.js';
import { executeSceneGameplayAction } from './SceneGameplayActions.js';
import { AuthoritativeProgression } from './AuthoritativeProgression.js';
import { inChurch, isManualMovementArea } from '../world/manualMovementPolicy.js';
import { AuthoritativeVehicles } from './AuthoritativeVehicles.js';
import { AuthoritativeArchaeology } from './AuthoritativeArchaeology.js';
import { AuthoritativeMinigames } from './AuthoritativeMinigames.js';
import { GameInteractionMenus } from './GameInteractionMenus.js';
import { isImmediateGameEvent, type GameEvent, type GameEventTiming } from './GameEvent.js';
import type { LocalAuthoritativeRuntime, LocalAuthoritativeRuntimeArgs } from './GameRuntime.js';
import type { GameSnapshot, ConnectionPresence, HostedCheckpointSummary } from './GameSnapshot.js';
import { normalizeDisplayName } from './connectionSettings.js';
import { ServerPerformance } from './ServerPerformance.js';
import { SimulationScheduler } from '../systems/simulationScheduler.js';
import { SnakeGame as Game } from '../game/snakeGame.js';
import { QuestRegistry } from '../quests/questRegistry.js';
import { defaultGameConfig, type GameConfig } from '../config/gameConfig.js';
import { copyGameSnapshot, type ServerMessage } from './gameProtocol.js';
import type { NetworkCommandResult, NetworkPublication } from './NetworkPublication.js';
import {
  markMultiplayer,
  multiplayerCommandType,
  multiplayerNow,
  multiplayerProfilingEnabled,
  multiplayerThresholds,
  type MultiplayerCommandTrace,
} from './MultiplayerProfiler.js';
import { SnapshotDeltaEncoder } from './SnapshotDelta.js';
import {
  awardAppleScore,
  awardBonusApple,
  stepBonusApple,
  stepHungerTimer,
} from '../features/basicGameplayHooks.js';

export type AuthoritativeGameSessionArgs = LocalAuthoritativeRuntimeArgs & {
  manageBasicFeatures?: boolean;
  allowDebugCommands?: boolean;
  requireCharacterCreation?: boolean;
};

type SnapshotHandler = (snapshot: GameSnapshot) => void;
type EventHandler = (event: GameEvent, sequence: number, timing?: GameEventTiming) => void;

export class AuthoritativeGameSession implements LocalAuthoritativeRuntime {
  private readonly connections = new Map<string, ConnectionPresence>();
  readonly performance = new ServerPerformance();
  private readonly diagnosticHandlers = new Set<DiagnosticSink>();
  private pendingOperations = 0;
  private activeCommandTrace?: MultiplayerCommandTrace;
  private activeOperation: { name: string; startedAt: number } | null = null;
  private maximumQueueWaitMs = 0;
  private maximumOperationMs = 0;
  private lastSlowDiagnosticAt = -Infinity;
  private diagnosticHandlerFailed = false;

  onDiagnostic(handler: DiagnosticSink): () => void {
    this.diagnosticHandlers.add(handler);
    return () => this.diagnosticHandlers.delete(handler);
  }

  getQueueDiagnostics() {
    return {
      pendingOperations: this.pendingOperations,
      activeOperation: this.activeOperation?.name ?? null,
      activeOperationMs: this.activeOperation
        ? performance.now() - this.activeOperation.startedAt
        : 0,
      maximumQueueWaitMs: this.maximumQueueWaitMs,
      maximumOperationMs: this.maximumOperationMs,
    };
  }

  private diagnose(
    event: string,
    fields: Record<string, unknown>,
    level: SessionDiagnostic['level'] = 'info',
  ): void {
    for (const handler of this.diagnosticHandlers) {
      try {
        handler({ level, event, fields });
      } catch (error) {
        if (!this.diagnosticHandlerFailed)
          console.error('[game-server] Diagnostic sink failed', error);
        this.diagnosticHandlerFailed = true;
      }
    }
  }

  private readonly profilingPublications = multiplayerProfilingEnabled();
  private networkProfileSequence = 0;
  private networkDirty = true;
  private networkRevision = 0;
  private networkEventSequence = 0;
  private networkBroadcastEventSequence = 0;
  private readonly networkPlayerEventSequences = new Map<PlayerId, number>();
  private readonly networkProjections = new Map<
    string,
    {
      encoder: SnapshotDeltaEncoder;
      revision: number;
      movementRevision: number;
      dirty: boolean;
      eventSequence: number;
    }
  >();

  private markNetworkDirty(playerId?: PlayerId): void {
    this.networkDirty = true;
    if (!playerId) {
      this.networkRevision++;
      return;
    }
    for (const peer of this.connections.values()) {
      if (peer.playerId !== playerId) continue;
      const projection = this.networkProjections.get(peer.connectionId);
      if (projection) projection.dirty = true;
    }
  }
  private movementSequence = 0;
  private movementEpoch = -1;
  private readonly movementSignatures = new Map<string, string>();
  private readonly movementHandlers = new Set<(update: MovementUpdate) => void>();

  onMovement(handler: (update: MovementUpdate) => void): () => void {
    this.movementHandlers.add(handler);
    return () => this.movementHandlers.delete(handler);
  }

  private publishMovementChanges(): void {
    for (const [id, authority] of this.turnAuthorities)
      authority.observeInterval(this.movementInterval(id), this.getMovementClockTime());
    if (!this.movementHandlers.size) return;
    const epoch = this.game.getReplicationEpoch();
    if (epoch !== this.movementEpoch) {
      this.movementSignatures.clear();
      this.movementEpoch = epoch;
    }
    for (const id of new Set([...this.connections.values()].map((peer) => peer.playerId))) {
      this.game.runForPlayer(id, () => {
        const runtime = this.game.getPlayer(id)!;
        const lifecycle = runtime.lifecycle?.kind;
        const player: MovementPlayer = {
          id,
          body: runtime.snake.bodySegments.map((point) => ({ ...point })),
          roomId: runtime.snake.currentRoomId,
          direction: { ...runtime.snake.directionVector },
          score: runtime.snake.score,
          alive: runtime.alive,
          activity:
            lifecycle === 'creating'
              ? 'creating-character'
              : lifecycle === 'death'
                ? 'death-encounter'
                : 'playing',
          movementRevision: this.movementRevisions.get(id) ?? 0,
          acknowledgedDirectionSequence: this.directionSequences.get(id),
          movementIntervalMs: this.movementInterval(id),
          movementAccumulatorMs: this.movementPhase(id),
          movementPhaseAtMs: this.getMovementTime(),
          movementGraceMs: this.turnGrace(id),
          movementAppliedTurnRevision: this.appliedTurnRevisions.get(id),
          directionQueue: runtime.snake.directionQueue,
          movementPredictionAllowed: !this.suspended.has(id) && this.predictionAllowed(id),
          movementGrid: this.game.config.grid,
        };
        // Phase alone does not publish; clients advance their own discrete clock.
        const signature = JSON.stringify({
          ...player,
          movementAccumulatorMs: 0,
          movementPhaseAtMs: 0,
        });
        if (this.movementSignatures.get(id) === signature) return;
        this.movementSignatures.set(id, signature);
        const update = {
          epoch,
          sequence: ++this.movementSequence,
          tick: this.getMovementTime(),
          player,
        };
        for (const handler of this.movementHandlers) handler(update);
      });
    }
  }
  private hosted = false;

  getPerformanceReport(reset = false) {
    const report = {
      ...this.performance.read(
        { ...this.game.getServerSimulationGauges(reset), connectedPlayers: this.connections.size },
        reset,
      ),
      ...this.getQueueDiagnostics(),
      backgroundWorld: this.worldWork?.report(reset),
      suspendedPlayers: this.suspended.size,
      players: [...this.connections.values()].slice(0, 32).map(({ playerId }) =>
        this.game.runForPlayer(playerId, () => ({
          playerId,
          alive: this.game.getPlayer(playerId)?.alive ?? false,
          roomId: this.game.getCurrentRoom().id,
          head: this.game.getSnakeBody()[0],
          held: this.suspended.has(playerId) || this.playerHeld(playerId),
          holdReason: this.suspended.has(playerId) ? 'suspended' : this.playerHoldReason(playerId),
          movementRevision: this.movementRevisions.get(playerId) ?? 0,
          movementIntervalMs: this.movementInterval(playerId),
          movementAccumulatorMs: this.actionElapsed.get(playerId) ?? 0,
        })),
      ),
      playersTruncated: this.connections.size > 32,
    };
    if (reset) {
      this.maximumQueueWaitMs = 0;
      this.maximumOperationMs = 0;
    }
    return report;
  }

  getConnectionSnapshot(playerId: PlayerId, detach = false): Promise<GameSnapshot> {
    return this.enqueue(async () => this.buildSnapshot(detach, playerId, true), 'snapshot');
  }

  openNetworkPublication(connectionId: string): Promise<GameSnapshot> {
    return this.enqueue(async () => {
      const playerId = this.connections.get(connectionId)?.playerId;
      if (!playerId) throw new Error('Unknown connection');
      const snapshot = this.buildSnapshot(true, playerId, true);
      const encoder = new SnapshotDeltaEncoder();
      encoder.encode(snapshot, true);
      this.networkProjections.set(connectionId, {
        encoder,
        revision: this.networkRevision,
        movementRevision: snapshot.players[playerId]?.movementRevision ?? 0,
        dirty: false,
        eventSequence: 0,
      });
      return snapshot;
    }, 'snapshot');
  }

  publishConnectionState(connectionId: string): Promise<NetworkPublication | undefined> {
    return this.enqueue(async () => this.buildNetworkPublication(connectionId), 'publication');
  }

  publishNetworkDeltas(publish: (publication: NetworkPublication) => void): Promise<void> {
    // Skip queue traffic when no connected projection has fallen behind.
    if (!this.networkProjections.size) return Promise.resolve();
    return this.enqueue(async () => {
      let publishCount = 0;
      for (const connectionId of this.networkProjections.keys()) {
        const publication = this.buildNetworkPublication(connectionId);
        if (!publication) continue;
        publish(publication);
        publishCount++;
      }
      if (publishCount) this.performance.publication();
    }, 'publication');
  }

  private buildNetworkPublication(
    connectionId: string,
    commandBarrier = false,
  ): NetworkPublication | undefined {
    const peer = this.connections.get(connectionId);
    const projection = this.networkProjections.get(connectionId);
    if (!peer || !projection) return;
    const { playerId } = peer;
    const eventSequence = Math.max(
      this.networkBroadcastEventSequence,
      this.networkPlayerEventSequences.get(playerId) ?? 0,
    );
    const movementRevision = this.movementRevisions.get(playerId) ?? 0;
    const resyncLocalMovement = commandBarrier && projection.movementRevision !== movementRevision;
    let encoded: NetworkPublication['encoded'];
    if (resyncLocalMovement || projection.dirty || projection.revision !== this.networkRevision) {
      const snapshot = this.buildSnapshot(false, playerId, true);
      const startedAt = performance.now();
      const delta = projection.encoder.encode(snapshot, true, false, resyncLocalMovement);
      if (delta.sequence !== undefined) {
        const serializedAt = performance.now();
        const text = JSON.stringify({ type: 'delta', delta } satisfies ServerMessage);
        encoded = {
          text,
          encodeMs: serializedAt - startedAt,
          serializationMs: performance.now() - serializedAt,
        };
        if (delta.movementResync || resyncLocalMovement)
          projection.movementRevision = movementRevision;
        if (this.profilingPublications && this.networkProfileSequence++ % 8 === 0) {
          const encoder = new TextEncoder();
          const bytes = (value: unknown) => encoder.encode(JSON.stringify(value)).byteLength;
          encoded.categoryBytes = {
            players: bytes(delta.state.players),
            viewport: bytes(delta.viewport),
            flags: bytes(delta.flags),
            roomPatches: bytes(delta.roomPatches),
            townPatch: bytes(delta.townPatch),
            actorChanges: bytes(delta.actors),
            checkpoint: bytes(delta.state.persistence),
            ...Object.fromEntries(
              Object.entries(delta.clientState).map(([key, value]) => [key, bytes(value)]),
            ),
          };
        }
      }
      projection.revision = this.networkRevision;
      projection.dirty = false;
    }
    if (!encoded && projection.eventSequence === eventSequence) return;
    const roomId = this.game.getPlayer(playerId)?.snake.currentRoomId;
    if (!roomId) throw new Error('Unknown player');
    projection.eventSequence = eventSequence;
    return {
      connectionId,
      playerId,
      roomId,
      epoch: this.game.getReplicationEpoch(),
      movementRevision,
      eventSequence,
      encoded,
    };
  }

  publishNetworkState(
    publish: (playerId: PlayerId, snapshot: GameSnapshot) => void,
  ): Promise<void> {
    return this.enqueue(async () => {
      if (!this.networkDirty) return;
      this.networkDirty = false;
      this.performance.publication();
      const startedAt = performance.now();
      let buildMs = 0;
      let deliveryMs = 0;
      let playerCount = 0;
      try {
        for (const playerId of new Set(
          [...this.connections.values()].map((peer) => peer.playerId),
        )) {
          const buildStartedAt = performance.now();
          const snapshot = this.buildSnapshot(false, playerId, true);
          buildMs += performance.now() - buildStartedAt;
          const deliveryStartedAt = performance.now();
          publish(playerId, snapshot);
          deliveryMs += performance.now() - deliveryStartedAt;
          playerCount++;
        }
      } catch (error) {
        // A failed publication must not discard unsent authoritative changes.
        this.markNetworkDirty();
        throw error;
      } finally {
        const durationMs = performance.now() - startedAt;
        if (durationMs >= 100)
          this.diagnose(
            'session.publication-breakdown',
            { durationMs, buildMs, deliveryMs, playerCount },
            'warn',
          );
      }
    }, 'publication');
  }
  private readonly administrators = new Set<PlayerId>();
  private readonly retainedPlayers = new Map<PlayerId, boolean>();
  private readonly resumeDigests = new Map<string, string>();
  private primaryClaimed = false;
  hasClaimedPrimaryCharacter(): boolean {
    return this.primaryClaimed;
  }
  resolveResumeDigest(digest: string): string | undefined {
    return this.resumeDigests.get(digest);
  }
  rememberResumeDigest(digest: string, playerId: string): void {
    if (!/^[0-9a-f]{64}$/.test(digest) || !this.game.getPlayer(playerId))
      throw new Error('Invalid resume ownership association');
    this.resumeDigests.set(digest, playerId);
    this.primaryClaimed = true;
  }
  private readonly expressions = new Map<PlayerId, { id: string; remainingMs: number }>();

  configureHosting(): void {
    this.hosted = true;
    this.game.enableServerSimulationFidelity();
    this.game.setTraversalDiagnostic((fields) => this.diagnose('room.layer-traversal', fields));
  }

  private canManageWorld(playerId: PlayerId): boolean {
    return (!this.hosted && this.connections.size === 0) || this.administrators.has(playerId);
  }

  private outcomeSequence = 0;
  private readonly outcomeStats = new Map<PlayerId, { score: number; length: number }>();
  private readonly publishedRooms = new Map<PlayerId, string>();
  private readonly playerInteractions = new Map<PlayerId, PlayerInteraction>();
  private readonly progression = new Map<PlayerId, AuthoritativeProgression>();
  private readonly suspended = new Map<
    PlayerId,
    {
      connectionId: string;
      recoveryExpiresAt: number;
      startedAt: number;
      interval: number;
      accumulator: number;
      eligible: boolean;
      publishedRevisions: number[];
    }
  >();
  private readonly movementRevisions = new Map<PlayerId, number>();
  private readonly directionSequences = new Map<PlayerId, number>();
  private readonly turnAuthorities = new Map<PlayerId, MovementTurnAuthority>();
  private readonly appliedTurnRevisions = new Map<PlayerId, number>();
  private movementClockAnchorAt: number | null = null;

  getMovementTime(): number {
    return this.movementTimeMs;
  }

  private resetMovementClock(): void {
    this.movementTimeMs = Number(this.game.getPlayer(this.localPlayerId)?.snake.flags.timeMs ?? 0);
    this.movementClockAnchorAt = null;
  }

  /** Probe time includes the fraction since the last real simulation update. */
  getMovementClockTime(): number {
    const tick = this.getMovementTime();
    if (
      !this.timer ||
      this.paused ||
      this.movementClockAnchorAt === null ||
      (this.hosted && !this.connections.size)
    )
      return tick;
    return tick + Math.min(20, Math.max(0, performance.now() - this.movementClockAnchorAt));
  }

  enableMovementGrace(playerId: PlayerId): Promise<void> {
    return this.enqueue(async () => {
      if (!this.manageBasicFeatures || this.turnAuthorities.has(playerId)) return;
      this.turnAuthorities.set(playerId, new MovementTurnAuthority());
      this.turnAuthorities
        .get(playerId)!
        .observeInterval(this.movementInterval(playerId), this.getMovementClockTime());
      this.actionElapsed.set(
        playerId,
        (this.actionElapsed.get(playerId) ?? 0) - TURN_COMMIT_GRACE_MS,
      );
    }, 'movement-grace');
  }

  private movementPhase(playerId: PlayerId): number {
    const grace = this.turnGrace(playerId);
    return Math.max(
      0,
      (this.actionElapsed.get(playerId) ?? -grace) +
        grace +
        (grace ? this.scheduler.getClockAccumulator('action') : 0),
    );
  }

  private turnGrace(playerId: PlayerId): number {
    return this.turnAuthorities.has(playerId) ? TURN_COMMIT_GRACE_MS : 0;
  }
  private readonly publishedMovementRevisions = new Map<
    string,
    Array<{ revision: number; at: number }>
  >();

  /** Only the transport records the bases it actually publishes, never client input. */
  recordPublishedMovement(connectionId: string, snapshot: GameSnapshot | MovementUpdate): void {
    const id = 'player' in snapshot ? snapshot.player.id : snapshot.localPlayerId;
    const revision =
      'player' in snapshot
        ? snapshot.player.movementRevision
        : snapshot.players[id]?.movementRevision;
    this.recordPublishedMovementRevision(connectionId, id, revision);
  }

  recordPublishedMovementRevision(connectionId: string, id: PlayerId, revision?: number): void {
    if (revision === undefined || this.connections.get(connectionId)?.playerId !== id) return;
    const at = Date.now();
    const recent = (this.publishedMovementRevisions.get(connectionId) ?? []).filter(
      (entry) => entry.revision !== revision && at - entry.at <= MOVEMENT_GRACE_MS,
    );
    this.publishedMovementRevisions.set(connectionId, [...recent, { revision, at }].slice(-160));
  }
  private readonly actionElapsed = new Map<PlayerId, number>();
  private readonly houseRestSteps = new Map<PlayerId, number>();
  private readonly vehicles: AuthoritativeVehicles;
  private readonly archaeology: AuthoritativeArchaeology;
  private readonly minigames: AuthoritativeMinigames;
  private readonly deaths: AuthoritativeDeaths;
  private readonly creation: AuthoritativeCharacterCreation;
  private readonly requireCharacterCreation: boolean;

  attachConnection(
    connectionId: string,
    name: string,
    identity?: { playerId: PlayerId; admin: boolean; resumeDigest?: string },
    replay?: MovementReplay,
  ): Promise<PlayerId> {
    return this.enqueue(async () => {
      if (identity) this.replaySuspendedMovement(identity.playerId, replay);
      return this.registerConnection(connectionId, name, identity);
    }, 'attach');
  }

  suspendConnection(connectionId: string): Promise<void> {
    return this.enqueue(async () => {
      const peer = this.connections.get(connectionId);
      if (!peer || this.suspended.has(peer.playerId)) return;
      this.turnAuthorities.get(peer.playerId)?.clear();
      const now = Date.now();
      const eligible = this.game.runForPlayer(peer.playerId, () =>
        this.predictionAllowed(peer.playerId),
      );
      this.suspended.set(peer.playerId, {
        connectionId,
        startedAt: now,
        recoveryExpiresAt: now + CONNECTION_RECOVERY_MS,
        interval: this.movementInterval(peer.playerId),
        accumulator: this.actionElapsed.get(peer.playerId) ?? 0,
        eligible,
        publishedRevisions: (this.publishedMovementRevisions.get(connectionId) ?? [])
          .filter((entry) => now - entry.at <= MOVEMENT_GRACE_MS)
          .map((entry) => entry.revision),
      });
      this.publishedMovementRevisions.delete(connectionId);
      this.networkProjections.delete(connectionId);
      peer.suspended = true;
      this.diagnose('player.suspended', {
        connectionId,
        playerId: peer.playerId,
        movementGraceMs: MOVEMENT_GRACE_MS,
        connectionRecoveryMs: CONNECTION_RECOVERY_MS,
        roomId: this.game.getPlayer(peer.playerId)?.snake.currentRoomId,
        interaction: this.playerInteractions.get(peer.playerId) ?? 'playing',
        predictionEligible: eligible,
      });
      this.markNetworkDirty();
    }, 'suspend');
  }

  private movementInterval(playerId: PlayerId): number {
    // Snapshot reads must not initialize or persist a player's skill runtime.
    return this.manageBasicFeatures
      ? Math.max(20, this.progression.get(playerId)?.intervalMs ?? 100)
      : 100;
  }

  private predictionAllowed(playerId: PlayerId): boolean {
    return (
      !this.paused &&
      this.game.getCharacterMode() === 'snake' &&
      Boolean(this.game.getPlayer(playerId)?.alive) &&
      !this.playerHeld(playerId)
    );
  }

  private replaySuspendedMovement(playerId: PlayerId, replay?: MovementReplay): void {
    let cappedPredictionSteps = 0;
    const suspension = this.suspended.get(playerId);
    const initialRevision = this.movementRevisions.get(playerId) ?? 0;
    const report = (
      reason: string,
      replayedSteps = 0,
      level: SessionDiagnostic['level'] = 'info',
    ) =>
      this.diagnose(
        'movement.replay',
        {
          playerId,
          connectionId: suspension?.connectionId,
          reason,
          requestedSteps: replay?.steps ?? 0,
          cappedPredictionSteps,
          replayedSteps,
          baseRevision: replay?.baseRevision,
          serverRevision: this.movementRevisions.get(playerId) ?? 0,
          alreadyAppliedSteps: replay ? Math.max(0, initialRevision - replay.baseRevision) : 0,
          suspendedMs: suspension ? Date.now() - suspension.startedAt : undefined,
        },
        level,
      );
    if (!suspension) {
      if (replay) report('no-suspension', 0, 'warn');
      return;
    }
    if (Date.now() >= suspension.recoveryExpiresAt) {
      report('connection-recovery-expired', 0, 'warn');
      this.unregisterConnection(suspension.connectionId, 'recovery-expired');
      return;
    }
    if (!replay) {
      report('no-input-replay');
      return;
    }
    if (Date.now() - suspension.startedAt > MOVEMENT_GRACE_MS) {
      report('movement-grace-expired');
      return;
    }
    if (!isMovementReplay(replay)) {
      report('invalid-inputs', 0, 'warn');
      return;
    }
    if (replay.connectionId !== suspension.connectionId) {
      report('attempt-mismatch', 0, 'warn');
      return;
    }
    const alreadyApplied = (this.movementRevisions.get(playerId) ?? 0) - replay.baseRevision;
    if (
      alreadyApplied < 0 ||
      alreadyApplied > MAX_PREDICTED_STEPS ||
      (alreadyApplied > 0 && !suspension.publishedRevisions.includes(replay.baseRevision))
    ) {
      report('revision-mismatch', 0, 'warn');
      return;
    }
    if (!suspension.eligible) {
      report('prediction-ineligible');
      return;
    }
    const elapsed = Math.min(MOVEMENT_GRACE_MS, Date.now() - suspension.startedAt);
    // A client cannot invent extra time or bank an arbitrary burst of movement.
    const budget = Math.max(
      0,
      Math.min(
        MAX_PREDICTED_STEPS,
        Math.floor((suspension.accumulator + elapsed) / suspension.interval),
      ),
    );
    const speculativeSteps = Math.max(0, replay.steps - alreadyApplied);
    const requestedSteps = Math.min(speculativeSteps, budget);
    const inputs = replay.inputs.map((input) => ({
      ...input,
      step: Math.max(0, input.step - alreadyApplied),
    }));
    if (
      speculativeSteps > budget + Math.ceil(MAX_CONNECTED_MOVEMENT_LEAD_MS / suspension.interval) ||
      replay.elapsedMs > elapsed + 100
    ) {
      report('time-budget-exceeded', 0, 'warn');
      return;
    }
    cappedPredictionSteps = speculativeSteps - requestedSteps;
    this.game.runForPlayer(playerId, () => {
      let input = 0;
      let spent = 0;
      let completed = 0;
      let stoppedBy = 'completed';
      const available = suspension.accumulator + Math.min(elapsed, replay.elapsedMs);
      for (let step = 0; step <= requestedSteps; step++) {
        if (!this.predictionAllowed(playerId)) {
          stoppedBy = 'player-held-or-dead';
          break;
        }
        while (inputs[input]?.step === step) {
          const direction = inputs[input++].direction;
          this.game.setDirection(direction.x, direction.y);
        }
        if (step === requestedSteps) break;
        const interval = this.movementInterval(playerId);
        if (spent + interval > available + 1) {
          stoppedBy = 'movement-time-budget';
          break;
        }
        const roomId = this.game.getCurrentRoom().id;
        const head = this.game.getSnakeBody()[0];
        const direction = this.game.getPlayer(playerId)!.snake.nextDirectionVector;
        const expected = { x: head.x + direction.x, y: head.y + direction.y };
        const health = this.game.getPlayerHealth().current;
        const result = this.stepPlayerAction(false, playerId);
        spent += interval;
        completed++;
        if (
          result.status === 'dead' ||
          this.game.getCurrentRoom().id !== roomId ||
          !this.predictionAllowed(playerId) ||
          this.game.getPlayerHealth().current < health ||
          this.game.getSnakeBody()[0]?.x !== expected.x ||
          this.game.getSnakeBody()[0]?.y !== expected.y
        ) {
          stoppedBy = result.status === 'dead' ? 'death' : 'authoritative-rule-or-collision';
          break;
        }
      }
      report(stoppedBy, completed);
      this.actionElapsed.set(
        playerId,
        completed === requestedSteps && this.predictionAllowed(playerId)
          ? Math.min(
              this.movementInterval(playerId) - 1,
              Math.max(0 - this.turnGrace(playerId), available - spent),
            )
          : 0,
      );
    });
  }

  detachConnection(connectionId: string, reason = 'disconnect'): Promise<void> {
    return this.enqueue(async () => {
      this.networkProjections.delete(connectionId);
      this.unregisterConnection(connectionId, reason);
      this.refreshSnapshot();
    }, 'detach');
  }

  registerConnection(
    connectionId: string,
    displayName: string,
    identity?: { playerId: PlayerId; admin: boolean; resumeDigest?: string },
  ): PlayerId {
    const primaryAttached = [...this.connections.values()].some(
      (peer) => peer.playerId === this.localPlayerId,
    );
    const playerId =
      identity?.playerId ?? (primaryAttached ? `player-${connectionId}` : this.localPlayerId);
    // Superseded sockets cannot detach or act for a replacement connection.
    for (const [id, peer] of this.connections)
      if (peer.playerId === playerId) {
        this.connections.delete(id);
        this.networkProjections.delete(id);
        this.publishedMovementRevisions.delete(id);
      }
    const resuming = this.suspended.delete(playerId);
    this.directionSequences.delete(playerId);
    if (this.turnAuthorities.has(playerId))
      this.turnAuthorities.set(playerId, new MovementTurnAuthority());
    const returning = this.retainedPlayers.has(playerId);
    const player = this.game.addConnectedPlayer(playerId, normalizeDisplayName(displayName));
    player.snake.flags.timeMs = Number(this.game.getFlag<number>('timeMs') ?? 0);
    if (this.requireCharacterCreation)
      this.game.runForPlayer(playerId, () => this.creation.ensure());
    if (this.manageBasicFeatures)
      this.game.runForPlayer(playerId, () => this.getProgression(playerId).refreshIfNeeded());
    player.alive = this.retainedPlayers.get(playerId) ?? (identity ? player.alive : true);
    this.retainedPlayers.delete(playerId);
    if (identity?.admin) this.administrators.add(playerId);
    else if (identity) this.administrators.delete(playerId);
    const attached = this.game.getPlayer(playerId)!;
    this.outcomeStats.set(playerId, {
      score: attached.snake.score,
      length: attached.snake.bodySegments.length,
    });
    this.markNetworkDirty();
    this.connections.set(connectionId, {
      connectionId,
      playerId,
      displayName: normalizeDisplayName(displayName),
    });
    if (identity?.resumeDigest) this.rememberResumeDigest(identity.resumeDigest, playerId);
    this.diagnose('player.attached', {
      connectionId,
      playerId,
      resumedWithinGrace: resuming,
      interaction: this.playerInteractions.get(playerId) ?? 'playing',
      returning,
      roomId: player.snake.currentRoomId,
      admin: this.administrators.has(playerId),
    });
    if (!resuming)
      this.emit({
        type: 'party.presence',
        name: player.name,
        status: returning ? 'reconnected' : 'joined',
      });
    return playerId;
  }

  unregisterConnection(connectionId: string, reason = 'disconnect'): void {
    this.publishedMovementRevisions.delete(connectionId);
    this.networkProjections.delete(connectionId);
    const peer = this.connections.get(connectionId);
    this.connections.delete(connectionId);
    if (!peer) return;
    this.networkPlayerEventSequences.delete(peer.playerId);
    this.diagnose('player.detached', {
      connectionId,
      playerId: peer.playerId,
      wasSuspended: this.suspended.has(peer.playerId),
      reason,
      roomId: this.game.getPlayer(peer.playerId)?.snake.currentRoomId,
    });
    this.suspended.delete(peer.playerId);
    this.interactions.remove(peer.playerId);
    this.setPlayerInteraction(peer.playerId, 'playing', 'detach');
    this.game.runForPlayer(peer.playerId, () => this.vehicles.abandon());
    this.minigames.reset(peer.playerId);
    this.archaeology.reset(peer.playerId);
    this.progression.delete(peer.playerId);
    this.actionElapsed.delete(peer.playerId);
    this.houseRestSteps.delete(peer.playerId);
    this.turnAuthorities.delete(peer.playerId);
    this.appliedTurnRevisions.delete(peer.playerId);
    this.administrators.delete(peer.playerId);
    this.expressions.delete(peer.playerId);
    this.emit({ type: 'party.presence', name: peer.displayName, status: 'left' });
    if (this.hosted) {
      const player = this.game.getPlayer(peer.playerId);
      if (player) {
        this.retainedPlayers.set(peer.playerId, player.alive);
        player.alive = false;
      }
    } else if (peer.playerId === this.localPlayerId) {
      const player = this.game.getPlayer(peer.playerId);
      if (player) player.alive = false;
    } else this.game.removeConnectedPlayer(peer.playerId);
  }

  private simulationPlayers(includeSuspended = false) {
    const ids =
      this.connections.size > 0
        ? [...new Set([...this.connections.values()].map((peer) => peer.playerId))]
        : this.hosted
          ? []
          : [this.localPlayerId];
    return ids
      .filter((id) => includeSuspended || !this.suspended.has(id))
      .map((id) => this.game.getPlayer(id))
      .filter((player): player is PlayerRuntime => player !== null && player.alive);
  }
  private paused = false;
  private work: Promise<void> = Promise.resolve();
  private timer: ReturnType<typeof setInterval> | undefined;
  private readonly dueSteps: Array<{
    clock: 'boss' | 'action' | 'actor' | 'bullet' | 'hazard';
    run: () => void | Promise<void>;
  }> = [];
  private readonly scheduler = new SimulationScheduler([
    {
      id: 'boss',
      intervalMs: 100,
      step: (ms) => this.dueSteps.push({ clock: 'boss', run: () => this.bossStep(undefined, ms) }),
    },
    {
      id: 'action',
      intervalMs: 20,
      step: () =>
        this.dueSteps.push({
          clock: 'action',
          run: () => {
            if (this.manageBasicFeatures) this.scheduledActionStep(20);
            else {
              this.legacyActionElapsed += 20;
              if (this.legacyActionElapsed >= 100) {
                this.legacyActionElapsed -= 100;
                this.actionStep(false);
              }
            }
          },
        }),
    },
    {
      id: 'actor',
      intervalMs: 100,
      step: (ms) =>
        this.dueSteps.push({
          clock: 'actor',
          run: async () => {
            await this.actorClockStep(ms);
          },
        }),
    },
    {
      id: 'bullet',
      intervalMs: 100,
      step: () =>
        this.dueSteps.push({
          clock: 'bullet',
          run: () => {
            this.bulletClockStep();
          },
        }),
    },
    {
      id: 'hazard',
      intervalMs: 100,
      step: () =>
        this.dueSteps.push({
          clock: 'hazard',
          run: () => {
            this.hazardClockStep();
          },
        }),
    },
  ]);
  private readonly game: SnakeGame;
  private legacyActionElapsed = 0;
  private readonly interactions: GameInteractionMenus;
  private readonly localPlayerId: PlayerId;
  private movementTimeMs = 0;
  private worldWork?: WorldWork;

  setBackgroundWorldWork(work: WorldWork): void {
    this.game.setBackgroundWorldWork(work);
    this.worldWork = work;
  }

  private prefetchOnApproach(): void {
    if (!this.worldWork) return;
    const room = parseCoordinateRoomId(this.game.getCurrentRoom().id);
    const head = this.game.getSnakeBody()[0];
    if (!head || !room) return;
    const direction = this.game.getDirection();
    const { cols, rows } = this.game.config.grid;
    const x = head.x - room.x * cols;
    const y = head.y - room.y * rows;
    if (
      (direction.x > 0 && x >= cols - 8) ||
      (direction.x < 0 && x < 8) ||
      (direction.y > 0 && y >= rows - 8) ||
      (direction.y < 0 && y < 8)
    ) {
      this.game
        .getWorld()
        .prefetchTerrain(
          `${room.x + direction.x},${room.y + direction.y},${room.z}`,
          this.worldWork,
        );
    }
  }
  private readonly saveStore: SaveStore<GameSaveData>;
  private readonly saveSlotId: string;
  private checkpoint: GameSaveData | null = null;
  private readonly manageBasicFeatures: boolean;
  private readonly allowDebugCommands: boolean;
  private readonly snapshotHandlers = new Map<SnapshotHandler, PlayerId>();
  private readonly eventHandlers = new Set<EventHandler>();
  /**
   * Room revisions each player's last local snapshot already published.
   * The read replica only follows the local player's stream, so streams
   * never consume each other's published state (debug snakes included).
   */
  private readonly localRoomRevisions = new Map<PlayerId, Map<string, number>>();
  private lastSnapshot: GameSnapshot;

  get rng(): import('../core/rng.js').RandomGenerator {
    return this.game.rng;
  }

  constructor(args: AuthoritativeGameSessionArgs) {
    this.game = args.game;
    this.deaths = new AuthoritativeDeaths(this.game, () =>
      this.getProgression(this.game.getLocalPlayerId()),
    );
    this.creation = new AuthoritativeCharacterCreation(this.game, () =>
      this.getProgression(this.game.getLocalPlayerId()),
    );
    this.requireCharacterCreation = args.requireCharacterCreation ?? false;
    this.vehicles = new AuthoritativeVehicles(this.game);
    this.minigames = new AuthoritativeMinigames(this.game);
    this.archaeology = new AuthoritativeArchaeology(this.game, (playerId, outcome) => {
      this.emitSnapshot();
      this.emit({ type: 'archaeology.outcome', playerId, outcome });
    });
    this.interactions = new GameInteractionMenus(this.game);
    this.localPlayerId = args.localPlayerId ?? this.game.getLocalPlayerId();
    this.resetMovementClock();
    // Bounty #33: every session owns a canonical store. Sessions without an
    // explicit durable store default to memory — the legacy flat slot is no
    // longer a hidden second pipeline.
    this.saveStore = args.saveStore ?? new MemorySaveStore<GameSaveData>();
    this.saveSlotId = args.saveSlotId ?? 'default';
    this.manageBasicFeatures = args.manageBasicFeatures ?? false;
    this.allowDebugCommands = args.allowDebugCommands ?? false;
    // The constructor's snapshot is internal; it must not consume the
    // full-world publish that the first delivered snapshot owes a replica.
    this.lastSnapshot = this.buildSnapshot(true, this.localPlayerId, false, false);
    for (const player of this.game.getPlayers())
      this.publishedRooms.set(player.id, player.snake.currentRoomId);
  }

  /** Production creation stays behind the same authority for either transport. */
  static async create(
    options: {
      config?: GameConfig;
      saveStore?: SaveStore<GameSaveData>;
      saveSlotId?: string;
      requireCharacterCreation?: boolean;
    } = {},
  ): Promise<AuthoritativeGameSession> {
    const registry = new QuestRegistry();
    await registry.loadBuiltIns();
    const game = new Game(options.config ?? defaultGameConfig, registry);
    game.reset();
    if (game.config.features.enabled.includes('wrapWall')) game.enableTeleport(true);
    const session = new AuthoritativeGameSession({
      ...options,
      game,
      manageBasicFeatures: true,
      requireCharacterCreation: options.requireCharacterCreation ?? true,
    });
    if (options.saveStore) {
      const checkpoint = await options.saveStore.load(session.saveSlotId);
      if (checkpoint) {
        if (!game.loadFromSaveData(checkpoint)) throw new Error('Cannot restore server checkpoint');
        session.checkpoint = checkpoint;
        if (checkpoint.hosted) {
          session.primaryClaimed = checkpoint.hosted.primaryClaimed;
          for (const [digest, id] of Object.entries(checkpoint.hosted.resumeDigests))
            session.resumeDigests.set(digest, id);
          for (const player of checkpoint.hosted.players) {
            game.restorePlayerCheckpoint(player);
            session.retainedPlayers.set(player.id, player.alive);
            game.getPlayer(player.id)!.alive = false;
          }
        }
        session.resetMovementClock();
      }
    }
    return session;
  }

  /** Commands, persistence, and asynchronous actor steps share one ordered queue. */
  executeNetworkCommand(
    connectionId: string,
    command: ClientCommand,
    trace?: MultiplayerCommandTrace,
  ): Promise<NetworkCommandResult> {
    if (!this.allowStep(command)) return Promise.resolve({ result: { ok: false }, trace });
    return this.enqueue(
      () => this.applyCommand(command),
      'command:' + multiplayerCommandType(command),
      (result) => {
        const player = this.game.getPlayer(command.playerId);
        const movementRevision = this.movementRevisions.get(command.playerId);
        const roomId = player?.snake.currentRoomId;
        if (trace) {
          trace.movementRevision = movementRevision;
          trace.roomRevision =
            roomId === undefined ? undefined : this.game.getRoomRevisions().get(roomId);
        }
        markMultiplayer(trace, 'projection-start');
        const publication =
          command.type === 'setDirection' || command.type === 'forceDirection'
            ? undefined
            : this.buildNetworkPublication(connectionId, true);
        markMultiplayer(trace, 'projection-complete');
        return {
          result,
          publication,
          trace,
          rejection:
            !result.ok && roomId !== undefined
              ? {
                  roomId,
                  head: player?.snake.bodySegments[0],
                  movementRevision,
                  mode: this.playerInteractions.get(command.playerId),
                  menuId: this.interactions.getView(command.playerId)?.id,
                }
              : undefined,
        };
      },
      trace,
    );
  }

  private readonly stepBudgets = new Map<string, StepBudget>();
  private allowStep(command: ClientCommand) {
    if (
      (command.type === 'manualStep' ||
        (command.type === 'farmToolAction' && command.action === 'step')) &&
      this.game.getPlayer(command.playerId)
    ) {
      const budget = this.stepBudgets.get(command.playerId) ?? new StepBudget();
      this.stepBudgets.set(command.playerId, budget);
      return budget.take(performance.now());
    }
    return true;
  }
  executeCommand(command: ClientCommand): Promise<CommandResult> {
    if (!this.allowStep(command)) return Promise.resolve({ ok: false });
    return this.enqueue(
      () => this.applyCommand(command),
      'command:' + multiplayerCommandType(command),
    );
  }

  private async applyCommand(command: ClientCommand): Promise<CommandResult> {
    if (this.suspended.has(command.playerId)) return { ok: false, reason: 'player-suspended' };
    if (!this.game.getPlayer(command.playerId)) return { ok: false, reason: 'unknown-player' };
    if (command.type === 'characterCreationAction') {
      const result = this.game.runForPlayer(command.playerId, () =>
        this.creation.choose(command.stage, command.optionId),
      );
      this.emitSnapshot();
      return result;
    }
    if (command.type === 'deathEncounterAction') {
      const result = this.game.runForPlayer(command.playerId, () =>
        this.deaths.choose(command.encounterId, command.revision, command.choice),
      );
      if (result.ok && this.game.getPlayer(command.playerId)?.lifecycle?.kind === 'active') {
        this.emit({
          type: 'party.activity',
          name: this.game.getPlayer(command.playerId)!.name,
          status: 'returned',
        });
        this.setPlayerInteraction(command.playerId, 'playing', command.type);
        this.actionElapsed.delete(command.playerId);
        this.turnAuthorities.get(command.playerId)?.clear();
        this.movementRevisions.set(
          command.playerId,
          (this.movementRevisions.get(command.playerId) ?? 0) + 1,
        );
      }
      this.emitSnapshot();
      return result;
    }
    const lifecycle = this.game.getPlayer(command.playerId)?.lifecycle;
    if (
      lifecycle &&
      lifecycle.kind !== 'active' &&
      ![
        'playerInteraction',
        'cosmeticAction',
        'characterCreationAction',
        'saveGame',
        'loadGame',
        'clearSave',
      ].includes(command.type)
    )
      return {
        ok: false,
        reason:
          lifecycle.kind === 'death'
            ? 'Finish your death encounter first.'
            : 'Finish creating your character first.',
      };
    if (command.type === 'actorAction' || command.type === 'datingAction') {
      if (
        this.archaeology.getView(command.playerId) &&
        !(command.type === 'actorAction' && command.action === 'close')
      )
        return { ok: false, reason: 'Finish the excavation first.' };
      const result = await this.game.runForPlayerAsync(command.playerId, () => {
        if (!this.game.getPlayer(command.playerId)?.alive)
          return Promise.resolve({ ok: false, reason: 'Respawn before acting.' });
        return command.type === 'actorAction'
          ? this.interactions.act(command.playerId, command)
          : Promise.resolve(this.interactions.date(command.playerId, command));
      });
      this.emitSnapshot();
      return result;
    }
    if (
      ['saveGame', 'loadGame', 'clearSave', 'pause', 'resume', 'debugAction'].includes(
        command.type,
      ) &&
      !this.canManageWorld(command.playerId)
    )
      return {
        ok: false,
        reason: 'Only the server owner can manage world settings and checkpoints.',
      };
    if (command.type === 'emote') {
      return this.game.runForPlayer(command.playerId, () => {
        if (
          !this.game.getPlayer(command.playerId)?.alive ||
          !this.game.getEmoticonState().owned.includes(command.emoticonId)
        )
          return { ok: false, reason: 'Emoticon is not available.' };
        this.expressions.set(command.playerId, { id: command.emoticonId, remainingMs: 5000 });
        this.emitSnapshot();
        return { ok: true };
      });
    }
    if (command.type === 'playerInteraction') {
      if (this.setPlayerInteraction(command.playerId, command.mode, 'client'))
        this.emitSnapshot(false, command.playerId);
      return { ok: true };
    }
    if (
      command.type === 'worldInteraction' &&
      command.action === 'property' &&
      command.optionId === 'rest'
    ) {
      const result = await this.game.runForPlayerAsync(command.playerId, () =>
        this.game.sleepAtHome(),
      );
      this.emitSnapshot();
      return result;
    }
    if (isSceneActionCommand(command)) {
      const result = this.game.runForPlayer(command.playerId, () => {
        if (!this.game.getPlayer(command.playerId)?.alive)
          return { ok: false, reason: 'Respawn before acting.' };
        if (command.type === 'debugAction' && !this.allowDebugCommands)
          return { ok: false, reason: 'Debug commands are disabled for this session.' };
        if (command.type === 'manualStep') {
          const resume = this.game.getFlag<boolean>('traversal.manualResumePending');
          const head = this.game.getSnakeBody()[0];
          if (
            !head ||
            (!resume &&
              !isManualMovementArea(this.game.getCurrentRoom(), head, this.game.config.grid))
          )
            return { ok: false, reason: 'Manual steps require a turn-step area.' };
          if (
            this.interactions.getView(command.playerId) ||
            this.minigames.getView(command.playerId) ||
            this.archaeology.getView(command.playerId) ||
            this.game.getFlag('vehicle.active') ||
            !['playing', 'manual'].includes(
              this.playerInteractions.get(command.playerId) ?? 'playing',
            )
          )
            return { ok: false, reason: 'Close the current menu before moving.' };
          if (command.direction) {
            this.game.handleCommand({
              type:
                resume || inChurch(this.game.getCurrentRoom(), head, this.game.config.grid)
                  ? 'forceDirection'
                  : 'setDirection',
              playerId: command.playerId,
              direction: command.direction,
            });
          }
          this.game.setFlag('traversal.manualResumePending', undefined);
          this.stepPlayerAction(false, command.playerId);
          return { ok: true };
        }
        if (command.type === 'vehicleAction') {
          if (command.action === 'enter' && this.archaeology.getView(command.playerId))
            return { ok: false, reason: 'Finish the excavation first.' };
          if (command.action === 'enter') return this.vehicles.enter(command.carId);
          if (command.action === 'exit') return this.vehicles.exit();
          if (command.action === 'input')
            return this.vehicles.input(command.throttle, command.steering);
          const result = this.game.buyGarageVehicle(
            command.action === 'buyGarageHelicopter'
              ? 'helicopter'
              : command.action === 'buyGarageBicycle'
                ? 'bicycle'
                : 'car',
          );
          return { ok: result.ok, message: result.message };
        }
        if (command.type === 'archaeologyAction') {
          if (
            command.action === 'start' &&
            (this.minigames.getView(command.playerId) ||
              this.game.getFlag('vehicle.active') ||
              this.game.getStructurePlacement() ||
              this.game.getForcedEncounter() ||
              this.game.getOfferedQuest())
          )
            return { ok: false, reason: 'Finish the current activity first.' };
          return this.archaeology.command(command);
        }
        if (command.type === 'minigameAction') {
          if (command.action === 'start' && this.archaeology.getView(command.playerId))
            return { ok: false, reason: 'Finish the excavation first.' };
          const before = this.game.getFlag<unknown[]>('fishing.catchJournal')?.length ?? 0;
          const result = this.minigames.command(command);
          if (
            this.hosted &&
            result.ok &&
            (this.game.getFlag<unknown[]>('fishing.catchJournal')?.length ?? 0) > before
          )
            this.awardHostedAchievements(command.playerId, []);
          return result;
        }
        if (command.type === 'progressionAction') {
          const progression = this.getProgression(command.playerId);
          if (command.action === 'bind' || command.action === 'usePrimary') {
            const result =
              command.action === 'bind'
                ? progression.actions.bind('q', command.abilityId)
                : progression.actions.use('q');
            progression.persist();
            return { ok: result.ok, reason: result.ok ? undefined : result.reason };
          }
          if (command.action === 'purchase') {
            if (!progression.skills.getDefinition(command.perkId))
              return { ok: false, reason: 'Unknown perk.' };
            const ok = Boolean(progression.skills.purchase(command.perkId));
            progression.refreshEquipment();
            if (this.hosted && ok) this.awardHostedAchievements(command.playerId, []);
            return { ok };
          }
          const cast = progression.skills.tryCastSpell(command.spellId);
          progression.persist();
          return { ok: cast.ok };
        }
        const result = executeSceneGameplayAction(this.game, command);
        if (result.ok && (command.type === 'inventoryAction' || command.type === 'specialAction')) {
          this.getProgression(command.playerId).refreshEquipment();
          if (this.hosted) {
            const events: AchievementEvent[] = [];
            if (command.type === 'inventoryAction' && command.action === 'equip') {
              const equipped = this.game
                .getInventory()
                .getAllEquipped()
                .find(([, itemId]) => itemId === command.itemId);
              if (equipped)
                events.push({
                  type: 'equipment:equipped',
                  itemId: command.itemId,
                  slot: equipped[0],
                });
            }
            this.awardHostedAchievements(command.playerId, events);
          }
        }
        return result;
      });
      this.emitSnapshot();
      return result;
    }
    if (isInteractionCommand(command)) {
      const result = await this.game.runForPlayerAsync(command.playerId, async () => {
        if (!this.game.getPlayer(command.playerId)?.alive && command.type !== 'closeInteraction')
          return { ok: false, reason: 'Respawn before acting.' };
        switch (command.type) {
          case 'openActor':
            return this.interactions.open(command.playerId, command.actorId);
          case 'closeInteraction':
            return this.interactions.close(command.playerId, command.menuId);
          case 'selectInteraction':
            return this.interactions.select(command.playerId, command.menuId, command.optionId);
        }
      });
      this.emitSnapshot();
      return result;
    }
    if (this.saveStore) {
      switch (command.type) {
        case 'saveGame': {
          const data = this.captureCheckpoint();
          this.applySaveChoices(
            data,
            command.religionChoice,
            command.classChoice,
            command.backgroundChoice,
          );
          await this.writeCheckpoint(data);
          this.emitSnapshot();
          return { ok: true, saved: true };
        }
        case 'loadGame': {
          await this.checkpointWrites;
          const data = await this.saveStore.load(this.saveSlotId);
          if (!data) return { ok: false, loaded: false };
          const loaded = this.applyLoadedCheckpoint(
            data,
            () => command.religionChoice,
            () => command.classChoice,
            () => command.backgroundChoice,
          );
          return { ok: loaded, loaded };
        }
        case 'clearSave':
          await this.clearSave();
          this.emitSnapshot();
          return { ok: true, cleared: true };
      }
    }
    return this.game.runForPlayer(command.playerId, () => this.handleCommand(command));
  }

  private getProgression(playerId: PlayerId): AuthoritativeProgression {
    let progression = this.progression.get(playerId);
    if (!progression) {
      progression = new AuthoritativeProgression(this.game);
      this.progression.set(playerId, progression);
    }
    progression.refreshIfNeeded();
    return progression;
  }

  advance(deltaMs: number): Promise<void> {
    const requestedAt = performance.now();
    return this.enqueue(async () => {
      const updateStartedAt = performance.now();
      if (!Number.isFinite(deltaMs) || deltaMs < 0) throw new Error('Invalid simulation delta');
      let expressionExpired = false;
      for (const [id, expression] of this.expressions) {
        expression.remainingMs -= deltaMs;
        if (expression.remainingMs <= 0) {
          this.expressions.delete(id);
          expressionExpired = true;
        }
      }
      // A lobby with only character-creation players has no world participant:
      // avoid running world clocks and rebuilding the same snapshot at 10 Hz.
      const running =
        !this.paused &&
        (this.hosted
          ? [...this.connections.values()].some(({ playerId }) => {
              const player = this.game.getPlayer(playerId);
              return player !== null && isPlayerInWorld(player);
            })
          : this.simulationPlayers(true).length > 0);
      let environmentMs = 0;
      if (running) {
        const startedAt = performance.now();
        this.advanceEnvironment(deltaMs);
        environmentMs = performance.now() - startedAt;
      }
      this.movementClockAnchorAt = running ? requestedAt : null;
      const schedulerStartedAt = performance.now();
      this.scheduler.update(deltaMs, {
        boss: running,
        action: running,
        actor: running,
        bullet: running,
        hazard: running,
      });
      const schedulerMs = performance.now() - schedulerStartedAt;
      const steps = this.dueSteps.splice(0);
      const clockMs: Record<string, number> = {};
      for (const { clock, run } of steps) {
        if (
          this.paused ||
          (this.hosted ? this.connections.size === 0 : this.simulationPlayers(true).length === 0)
        )
          break;
        const stepStartedAt = performance.now();
        try {
          await run();
        } finally {
          clockMs[clock] = (clockMs[clock] ?? 0) + performance.now() - stepStartedAt;
        }
      }
      if (expressionExpired) this.emitSnapshot();
      if (running || expressionExpired) this.markNetworkDirty();
      const durationMs = performance.now() - updateStartedAt;
      this.performance.update(durationMs);
      if (this.hosted) this.performance.simulationClocks(this.scheduler.getDiagnostics(), clockMs);
      if (durationMs >= 100)
        this.diagnose(
          'session.simulation-breakdown',
          { durationMs, environmentMs, schedulerMs, clockMs, scheduledSteps: steps.length },
          'warn',
        );
    }, 'simulation');
  }

  stepLocalVehicle(
    deltaMs: number,
    input: import('../vehicles/carPhysics.js').CarControlInput,
    onApple: import('./AuthoritativeVehicles.js').VehicleAppleListener,
  ): void {
    this.vehicles.input(input.throttle, input.steering);
    this.vehicles.step(deltaMs, false, onApple);
  }

  /** Shared environment clock for the headless scheduler and the legacy local clock adapter. */
  advanceEnvironment(deltaMs: number): void {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) throw new Error('Invalid simulation delta');
    const elapsed = Math.min(deltaMs, 250);
    this.movementTimeMs += elapsed;
    const previousTime = Number(this.game.getFlag<number>('timeMs') ?? 0);
    const now = previousTime + elapsed;
    this.game.setFlag('timeMs', now);
    for (const player of this.simulationPlayers(true)) player.snake.flags.timeMs = now;
    this.game.advanceRoadTraffic(previousTime, now);
    this.game.updateAtmosphere(elapsed);
    for (const player of this.simulationPlayers()) {
      this.game.runForPlayer(player.id, () => this.game.tickFishingDerby(now));
    }
    for (const player of this.simulationPlayers()) {
      this.game.runForPlayer(player.id, () => this.game.tickFreeMovementCompression(elapsed));
    }
    if (this.manageBasicFeatures)
      for (const player of this.simulationPlayers())
        this.game.runForPlayer(player.id, () => {
          this.game.tickHouseGarden(elapsed);
          this.minigames.step(elapsed);
          this.archaeology.step(elapsed);
          this.vehicles.step(
            elapsed,
            (this.playerInteractions.get(player.id) ?? 'playing') !== 'playing' ||
              Boolean(this.interactions.getView(player.id)) ||
              Boolean(this.minigames.getView(player.id)),
          );
        });
  }

  start(onError: (error: unknown) => void): void {
    if (this.timer) return;
    let last = performance.now();
    this.movementClockAnchorAt = last;
    let advancing = false;
    this.timer = setInterval(() => {
      if (advancing) return;
      const now = performance.now();
      const delta = now - last;
      last = now;
      advancing = true;
      void this.advance(delta)
        .catch(onError)
        .finally(() => {
          advancing = false;
        });
    }, 20);
  }

  stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  async flush(): Promise<void> {
    await this.work;
  }

  private enqueue<T>(operation: () => Promise<T>, name?: string): Promise<T>;
  private enqueue<T, R>(
    operation: () => Promise<T>,
    name: string,
    followup: (result: T) => R,
    trace?: MultiplayerCommandTrace,
  ): Promise<R>;
  private enqueue<T, R>(
    operation: () => Promise<T>,
    name = 'operation',
    followup?: (result: T) => R,
    trace?: MultiplayerCommandTrace,
  ): Promise<T | R> {
    const queuedAt = performance.now();
    markMultiplayer(trace, 'authority-enqueued');
    this.pendingOperations++;
    const next = this.work.then(async () => {
      const startedAt = performance.now();
      const waitMs = startedAt - queuedAt;
      this.maximumQueueWaitMs = Math.max(this.maximumQueueWaitMs, waitMs);
      this.activeOperation = { name, startedAt };
      this.activeCommandTrace = trace;
      markMultiplayer(trace, 'authority-start');
      try {
        let result: T;
        try {
          result = await operation();
          markMultiplayer(trace, 'authority-committed');
        } finally {
          // Snapshot reads/publications must not trigger gameplay side effects.
          if (this.manageBasicFeatures && name !== 'snapshot' && name !== 'publication') {
            const ids = new Set([
              this.localPlayerId,
              ...[...this.connections.values()].map((peer) => peer.playerId),
            ]);
            for (const id of ids)
              if (this.game.getPlayer(id))
                this.game.runForPlayer(id, () => this.publishGameplayOutcome(id));
          }
        }
        markMultiplayer(trace, 'authority-complete');
        return followup ? followup(result) : result;
      } finally {
        const durationMs = performance.now() - startedAt;
        this.maximumOperationMs = Math.max(this.maximumOperationMs, durationMs);
        this.pendingOperations--;
        this.activeOperation = null;
        this.activeCommandTrace = undefined;
        if (
          (waitMs >= multiplayerThresholds.queue ||
            durationMs >= multiplayerThresholds.operation) &&
          performance.now() - this.lastSlowDiagnosticAt >= 1000
        ) {
          this.lastSlowDiagnosticAt = performance.now();
          this.diagnose(
            'session.slow-operation',
            {
              operation: name,
              correlationId: trace?.id,
              waitMs,
              durationMs,
              pendingOperations: this.pendingOperations,
            },
            'warn',
          );
        }
      }
    });
    this.work = next.then(
      () => {},
      () => {},
    );
    return next;
  }

  handleCommand(command: ClientCommand): CommandResult {
    if (
      ['saveGame', 'loadGame', 'clearSave', 'pause', 'resume'].includes(command.type) &&
      !this.canManageWorld(command.playerId)
    )
      return {
        ok: false,
        reason: 'Only the server owner can manage world settings and checkpoints.',
      };
    if (isInteractionCommand(command) || isSceneActionCommand(command))
      return { ok: false, reason: 'Interaction commands require the session queue.' };
    if (
      this.game.getLocalPlayerId() !== command.playerId &&
      this.game.getPlayer(command.playerId)
    ) {
      return this.game.runForPlayer(command.playerId, () => this.handleCommand(command));
    }
    const player = this.game.getPlayer(command.playerId);
    if (!player) {
      return { ok: false, reason: 'unknown-player' };
    }
    if (
      !player.alive &&
      [
        'setDirection',
        'forceDirection',
        'interact',
        'chooseOption',
        'talkToActor',
        'useItem',
      ].includes(command.type)
    ) {
      return { ok: false, reason: 'Respawn before acting.' };
    }

    if (command.type === 'talkToActor') {
      // Scoped to the talking player: proximity and conversation resolve
      // against their body and room, and the message lands in their snapshot.
      const result = this.game.runForPlayer(command.playerId, () =>
        this.game.talkToNearbyActor(command.actorId),
      );
      this.emitSnapshot();
      return result;
    }

    if (
      command.type === 'forceDirection' &&
      this.turnAuthorities.has(command.playerId) &&
      !isManualMovementArea(
        this.game.getCurrentRoom(),
        this.game.getSnakeBody()[0],
        this.game.config.grid,
      ) &&
      !this.game.getFlag<boolean>('traversal.manualResumePending')
    )
      return { ok: false, reason: 'movement-requires-intended-step' };

    if (command.type === 'restartRun' && this.connections.size > 0) {
      for (const peer of this.connections.values())
        if (peer.playerId === command.playerId)
          this.publishedMovementRevisions.delete(peer.connectionId);
      this.vehicles.abandon();
      this.minigames.reset(command.playerId);
      this.archaeology.reset(command.playerId);
      this.actionElapsed.delete(command.playerId);
      this.turnAuthorities.get(command.playerId)?.clear();
      this.movementRevisions.set(
        command.playerId,
        (this.movementRevisions.get(command.playerId) ?? 0) + 1,
      );
      this.expressions.delete(command.playerId);
      this.interactions.remove(command.playerId);
      this.setPlayerInteraction(command.playerId, 'playing', command.type);
      this.game.respawnConnectedPlayer(command.playerId);
      this.game.getPlayer(command.playerId)!.alive = true;
      this.emitSnapshot();
      return { ok: true };
    }
    if (command.type === 'restartRun') {
      this.publishedMovementRevisions.clear();
      this.vehicles.reset();
      this.minigames.reset();
      this.archaeology.reset();
      this.progression.clear();
      this.actionElapsed.clear();
      this.houseRestSteps.clear();
      for (const authority of this.turnAuthorities.values()) authority.clear();
      for (const player of this.game.getPlayers())
        this.movementRevisions.set(player.id, (this.movementRevisions.get(player.id) ?? 0) + 1);
      for (const suspension of this.suspended.values()) suspension.eligible = false;
      this.interactions.reset();
      for (const playerId of this.playerInteractions.keys())
        this.setPlayerInteraction(playerId, 'playing', 'world-reset');
      this.game.reset();
      this.resetMovementClock();
      this.game.getPlayer(command.playerId)!.alive = true;
      this.paused = false;
      if (this.game.config.features.enabled.includes('wrapWall')) this.game.enableTeleport(true);
      for (const id of ['boss', 'action', 'actor', 'bullet', 'hazard'])
        this.scheduler.resetClock(id);
      this.emitSnapshot();
      return { ok: true };
    }

    if (command.type === 'pause') {
      this.paused = true;
      for (const [id, authority] of this.turnAuthorities) {
        authority.clear();
        this.actionElapsed.set(id, -TURN_COMMIT_GRACE_MS);
      }
    }
    if (command.type === 'resume') this.paused = false;
    if (command.type === 'interact') this.game.resolveQuestInteraction();
    if (command.type === 'chooseOption') this.game.resolveQuestInteraction(command.choiceId);
    if (command.type === 'useItem') {
      const result = this.game.useInventoryItem(command.itemId);
      if (result.ok && this.manageBasicFeatures) {
        this.getProgression(command.playerId).refreshEquipment();
        if (this.hosted && result.consume !== false)
          this.awardHostedAchievements(command.playerId, [
            { type: 'item:consumed', itemId: command.itemId },
          ]);
      }
      this.emitSnapshot();
      return {
        ok: result.ok,
        reason: result.ok ? undefined : result.message,
        message: result.message,
        color: result.color,
      };
    }

    if (command.type === 'saveGame') {
      this.saveGame(command.religionChoice, command.classChoice, command.backgroundChoice);
      return { ok: true, saved: true };
    }

    if (command.type === 'loadGame') {
      const loaded = this.loadGame(
        () => command.religionChoice,
        () => command.classChoice,
        () => command.backgroundChoice,
      );
      return { ok: loaded, loaded };
    }

    if (command.type === 'clearSave') {
      this.clearSaveSync();
      this.emitSnapshot();
      return { ok: true, cleared: true };
    }

    if (
      command.type === 'setDirection' &&
      this.turnAuthorities.has(command.playerId) &&
      this.predictionAllowed(command.playerId)
    ) {
      const revision = this.movementRevisions.get(command.playerId) ?? 0;
      const now = this.getMovementTime();
      const reason = this.turnAuthorities
        .get(command.playerId)!
        .submit(
          command,
          revision,
          this.movementPhase(command.playerId) - TURN_COMMIT_GRACE_MS,
          this.movementInterval(command.playerId),
          now,
        );
      this.diagnose('movement.turn', {
        playerId: command.playerId,
        inputSequence: command.inputSequence,
        intendedRevision: command.intendedRevision,
        serverRevision: revision,
        estimatedInputAgeMs:
          command.estimatedServerTimeMs === undefined
            ? undefined
            : now - command.estimatedServerTimeMs,
        serverMovementTimeMs: now,
        estimatedServerTimeMs: command.estimatedServerTimeMs,
        graceMs: TURN_COMMIT_GRACE_MS,
        reason: reason ?? 'scheduled',
      });
      return { ok: reason === null || reason === 'duplicate-turn', reason: reason ?? undefined };
    }
    if (
      command.type === 'setDirection' &&
      command.inputSequence !== undefined &&
      command.inputSequence <= (this.directionSequences.get(command.playerId) ?? -1)
    )
      return { ok: true };
    this.game.handleCommand(command);
    if (command.type === 'setDirection' && command.inputSequence !== undefined)
      this.directionSequences.set(command.playerId, command.inputSequence);
    this.emitSnapshot();
    return { ok: true };
  }

  private setPlayerInteraction(
    playerId: PlayerId,
    mode: PlayerInteraction,
    source: string,
  ): boolean {
    const previous = this.playerInteractions.get(playerId) ?? 'playing';
    if (previous === mode) return false;
    if (mode === 'playing') this.playerInteractions.delete(playerId);
    else {
      this.playerInteractions.set(playerId, mode);
      this.turnAuthorities.get(playerId)?.clear();
      this.actionElapsed.set(playerId, -this.turnGrace(playerId));
    }
    this.diagnose('movement.interaction', {
      playerId,
      previous,
      mode,
      source,
      roomId: this.game.getPlayer(playerId)?.snake.currentRoomId,
      movementRevision: this.movementRevisions.get(playerId) ?? 0,
    });
    return true;
  }

  getPlayerMovementDiagnostic(playerId: PlayerId) {
    const player = this.game.getPlayer(playerId);
    if (!player) return undefined;
    return this.game.runForPlayer(playerId, () => {
      const holdReason = this.suspended.has(playerId)
        ? 'suspended'
        : this.paused
          ? 'world-paused'
          : this.playerHoldReason(playerId);
      const room = this.game.getCurrentRoom();
      const local = this.game.getSnakeHeadLocal();
      const manual = this.usesManualMovement();
      return {
        alive: player.alive,
        tile: local ? { ...local, glyph: room.layout[local.y]?.[local.x] } : undefined,
        controlMode:
          manual &&
          (holdReason === 'manual-area' ||
            holdReason === 'manual-resume' ||
            holdReason === 'playerInteraction:manual')
            ? 'manual'
            : holdReason
              ? 'held'
              : 'automatic',
        held: holdReason !== null,
        holdReason,
        interaction: this.playerInteractions.get(playerId) ?? 'playing',
        movementRevision: this.movementRevisions.get(playerId) ?? 0,
        appliedTurnRevision: this.appliedTurnRevisions.get(playerId),
      };
    });
  }

  private usesManualMovement(): boolean {
    const head = this.game.getSnakeBody()[0];
    return (
      this.manageBasicFeatures &&
      Boolean(
        head &&
        (this.game.getFlag<boolean>('traversal.manualResumePending') ||
          isManualMovementArea(this.game.getCurrentRoom(), head, this.game.config.grid)),
      )
    );
  }

  private playerHeld(playerId: PlayerId): boolean {
    return this.playerHoldReason(playerId) !== null;
  }

  private playerHoldReason(playerId: PlayerId): string | null {
    const lifecycle = this.game.getPlayer(playerId)?.lifecycle;
    if (lifecycle && lifecycle.kind !== 'active') return lifecycle.kind;
    if (this.game.getForcedEncounter()) return 'forced-encounter';
    if (this.game.getOfferedQuest()) return 'quest-offer';
    if (this.minigames.getView(playerId)) return 'minigame';
    if (this.archaeology.getView(playerId)) return 'archaeology';
    if (this.interactions.getView(playerId)) return 'interaction';
    const interaction = this.playerInteractions.get(playerId) ?? 'playing';
    if (interaction !== 'playing') return `playerInteraction:${interaction}`;
    if (this.game.getFlag('vehicle.active')) return 'vehicle';
    if (this.manageBasicFeatures && this.game.getFlag<boolean>('traversal.manualResumePending'))
      return 'manual-resume';
    if (this.usesManualMovement()) return 'manual-area';
    if (this.game.getStructurePlacement()) return 'construction';
    return null;
  }

  private scheduledActionStep(deltaMs: number): void {
    for (const player of this.simulationPlayers())
      this.game.runForPlayer(player.id, () => {
        if (this.playerHeld(player.id)) {
          this.actionElapsed.set(player.id, 0 - this.turnGrace(player.id));
          this.turnAuthorities.get(player.id)?.clear();
          return;
        }
        this.getProgression(player.id).refreshIfNeeded();
        this.turnAuthorities
          .get(player.id)
          ?.observeInterval(this.movementInterval(player.id), this.getMovementClockTime());
        let elapsed = (this.actionElapsed.get(player.id) ?? -this.turnGrace(player.id)) + deltaMs;
        let interval = this.movementInterval(player.id);
        while (elapsed >= interval && player.alive && !this.playerHeld(player.id)) {
          elapsed -= interval;
          this.actionElapsed.set(player.id, elapsed);
          this.stepPlayerAction(false, player.id);
          interval = this.movementInterval(player.id);
          this.turnAuthorities
            .get(player.id)
            ?.observeInterval(interval, this.getMovementClockTime());
        }
        this.actionElapsed.set(player.id, elapsed);
      });
  }

  actionStep(paused: boolean): StepResult {
    let first: StepResult | undefined;
    for (const player of this.simulationPlayers()) {
      const result = this.game.runForPlayer(player.id, () =>
        this.stepPlayerAction(paused || this.playerHeld(player.id), player.id),
      );
      first ??= result;
    }
    return first ?? this.game.actionStep(true);
  }

  private stepPlayerAction(paused: boolean, playerId: PlayerId): StepResult {
    const startedAt = performance.now();
    if (!paused) {
      const revision = (this.movementRevisions.get(playerId) ?? 0) + 1;
      for (const turn of this.turnAuthorities.get(playerId)?.take(revision) ?? []) {
        this.game.handleCommand(turn);
        this.directionSequences.set(playerId, turn.inputSequence);
        const next = this.game.getPlayer(playerId)!.snake.nextDirectionVector;
        const applied = next.x === turn.direction.x && next.y === turn.direction.y;
        if (applied) this.appliedTurnRevisions.set(playerId, revision);
        this.diagnose('movement.turn-applied', {
          playerId,
          inputSequence: turn.inputSequence,
          intendedRevision: turn.intendedRevision,
          appliedRevision: revision,
          reason: applied ? 'applied' : 'illegal-turn-or-movement-lock',
        });
      }
    }
    const turnMs = performance.now() - startedAt;
    const scoreBefore = this.game.getScore();
    const lengthBefore = this.game.getSnakeLength();
    const beforeHead = this.game.getSnakeBody()[0];
    const coreStartedAt = performance.now();
    const result = this.game.actionStep(paused, { advanceBombs: !this.manageBasicFeatures });
    const coreActionMs = performance.now() - coreStartedAt;
    if (!paused)
      this.movementRevisions.set(playerId, (this.movementRevisions.get(playerId) ?? 0) + 1);
    this.resolvePlayerDeath(result, playerId);
    if (this.manageBasicFeatures && !paused && result.status !== 'dead') {
      const progression = this.getProgression(playerId);
      progression.refreshIfNeeded();
      progression.skills.tick();
      progression.persist();
    }
    if (result.status === 'dead') {
      this.game.getPlayer(playerId)!.alive = false;
    }
    if (this.manageBasicFeatures && !paused && result.status !== 'dead') {
      const enabled = this.game.config.features.enabled;
      if (enabled.includes('hungerTimer')) stepHungerTimer(this.game);
      if (enabled.includes('bonusApple')) stepBonusApple(this.game, this.game.rng);
      if (result.apple.eaten) {
        const score = (amount: number) =>
          this.game.addScore(this.getProgression(playerId).skills.modifyScoreGain(amount));
        if (enabled.includes('coreScore')) awardAppleScore(this.game, score);
        if (enabled.includes('bonusApple')) awardBonusApple(this.game, score);
        if (enabled.includes('hungerTimer')) this.game.setFlag('timeSinceEat', 0);
      }
    }
    if (this.manageBasicFeatures && !paused) {
      if (result.status !== 'dead' && this.game.isInPlayerHouseInterior()) {
        this.game.setFlag('timeSinceEat', 0);
        const steps = (this.houseRestSteps.get(playerId) ?? 0) + 1;
        if (steps === 60) {
          this.houseRestSteps.delete(playerId);
          this.game.addScore(1);
          this.game.growSnake(1);
          this.game.setFlag('ui.houseRestPulse', true);
        } else this.houseRestSteps.set(playerId, steps);
      } else this.houseRestSteps.delete(playerId);
    }
    if (!paused && playerId === this.localPlayerId) {
      const debugResult = this.game.stepDebugPlayers();
      if (debugResult.appleEaten) {
        this.emit({
          type: 'toast',
          message: `Debug snake ate ${debugResult.appleTypeId ?? 'an apple'}.`,
        });
      }
      if (debugResult.died) {
        this.emit({
          type: 'player.died',
          playerId: 'debug-player-2',
          reason: debugResult.deathReason ?? 'unknown',
        });
      }
    }
    if (!paused && result.status !== 'dead') {
      this.prefetchOnApproach();
      if (this.hosted && this.manageBasicFeatures) {
        const events = drainAchievementEvents(this.game);
        if (result.roomChanged) {
          const room = this.game.getCurrentRoom();
          const town = this.game.getCurrentTown();
          if (town) events.push({ type: 'town:entered', townId: town.id, name: town.name });
          if (room.layer?.templateId === 'thievesGuild')
            events.push({
              type: 'guild:enteredHideout',
              townId: room.layer.townId ?? 'unknown-town',
            });
        }
        const head = this.game.getSnakeBody()[0];
        if (
          head &&
          (result.roomChanged || head.x !== beforeHead?.x || head.y !== beforeHead?.y) &&
          this.game.isSnakeHeadOnWaterTile()
        ) {
          const room = this.game.getCurrentRoom();
          events.push({ type: 'water:swamTile', roomId: room.id, biomeId: room.biomeId });
        }
        if (result.apple.eaten && result.apple.worldPosition)
          events.push({ type: 'apple:eaten', appleTypeId: result.apple.typeId ?? 'normal' });
        if (
          events.length ||
          result.roomChanged ||
          result.questsCompleted.length ||
          scoreBefore !== this.game.getScore() ||
          lengthBefore !== this.game.getSnakeLength()
        ) {
          this.awardHostedAchievements(playerId, events);
        }
      }
    }
    const effectsMs = performance.now() - coreStartedAt - coreActionMs;
    const outcomeStartedAt = performance.now();
    this.emitSnapshot();
    if (
      this.hosted &&
      this.manageBasicFeatures &&
      !paused &&
      result.apple.eaten &&
      result.apple.consumedSpawnId !== undefined &&
      result.apple.worldPosition
    ) {
      this.emit({
        type: 'apple.bite',
        playerId,
        epoch: this.game.getReplicationEpoch(),
        revision: this.movementRevisions.get(playerId) ?? 0,
        spawnId: result.apple.consumedSpawnId,
        committedAt: performance.timeOrigin + outcomeStartedAt,
        typeId: result.apple.typeId ?? 'normal',
        streak: Number(this.game.getFlag('appleStreak') ?? 0),
        violenceLevel: Number(this.game.getFlag('killstreak.appleJuiceLevel') ?? 0),
        roomId: this.game.getCurrentRoom().id,
        position: result.apple.worldPosition,
      });
    }
    if (this.manageBasicFeatures && !paused)
      this.publishGameplayOutcome(
        playerId,
        describeActionOutcome(result, {
          movementRevision: this.movementRevisions.get(playerId),
          scoreBefore,
          lengthBefore,
          scoreAfter: this.game.getScore(),
          lengthAfter: this.game.getSnakeLength(),
          head: this.game.getSnakeBody()[0] ?? null,
          roomId: this.game.getCurrentRoom().id,
        }),
      );
    if (this.eventHandlers.size > 0) this.emitStepEvents(result, playerId);
    const outcomeMs = performance.now() - outcomeStartedAt;
    const durationMs = performance.now() - startedAt;
    if (durationMs >= 100)
      this.diagnose(
        'session.action-step-breakdown',
        { playerId, paused, durationMs, turnMs, coreActionMs, effectsMs, outcomeMs },
        'warn',
      );
    return result;
  }

  bossStep(
    onEvent?: (event: import('../systems/boss.js').BossEvent) => void,
    stepMs?: number,
  ): void {
    const context = this.simulationPlayers(true).find(isPlayerInWorld)?.id ?? this.localPlayerId;
    this.game.runForPlayer(context, () =>
      this.game.bossStep((event) => {
        onEvent?.(event);
        if (this.manageBasicFeatures)
          for (const player of this.simulationPlayers())
            if (player.snake.currentRoomId === this.game.getCurrentRoom().id)
              this.emit({ type: 'boss.outcome', playerId: player.id, event });
      }, stepMs),
    );
    this.emitSnapshot();
  }

  async actorClockStep(stepMs?: number): Promise<StepResult | null> {
    const startedAt = performance.now();
    const playerId = this.hosted
      ? (this.simulationPlayers(true).find(isPlayerInWorld)?.id ??
        this.connections.values().next().value?.playerId)
      : this.localPlayerId;
    if (!playerId) return null;
    try {
      return await this.game.runForPlayerAsync(playerId, () =>
        this.runAsyncClockStep(() => this.game.actorClockStep(stepMs), playerId),
      );
    } finally {
      this.performance.actor(performance.now() - startedAt);
    }
  }

  hazardClockStep(): StepResult | null {
    let first: StepResult | null = this.manageBasicFeatures ? this.game.bombClockStep() : null;
    if (first) {
      this.resolvePlayerDeath(first, this.localPlayerId);
      if (first.status === 'dead') this.game.getPlayer(this.localPlayerId)!.alive = false;
    }
    for (const player of this.simulationPlayers(true)) {
      if (!isPlayerInWorld(player)) continue;
      const result = this.game.runForPlayer(player.id, () => {
        const result = this.game.hazardClockStep();
        if (result) this.resolvePlayerDeath(result, player.id);
        return result;
      });
      if (result?.status === 'dead') player.alive = false;
      if (result && this.eventHandlers.size > 0) this.emitStepEvents(result, player.id);
      first ??= result;
    }
    this.emitSnapshot();
    return first;
  }

  bulletClockStep(): StepResult | null {
    return this.runClockStep(() => this.game.bulletClockStep());
  }

  /**
   * Synchronous, frame-local presentation read. Do not retain or publish this
   * snapshot: its room data is owned by the simulation. In particular this
   * must not consume local replication revisions or clone the whole world.
   */
  getLocalRenderSnapshot(): GameSnapshot {
    const snapshot = this.game.getSnapshot(this.localPlayerId);
    for (const player of Object.values(snapshot.players)) {
      const runtime = this.game.getPlayer(player.id);
      if (!player.isLocal && runtime?.lifecycle && runtime.lifecycle.kind !== 'active') {
        player.alive = false;
      }
      player.activeEmoticon = this.expressions.get(player.id)?.id ?? null;
    }
    snapshot.connections = Object.fromEntries(this.connections);
    return snapshot;
  }

  getSnapshot(playerId = this.localPlayerId): GameSnapshot {
    this.lastSnapshot = this.buildSnapshot(true, playerId);
    return this.lastSnapshot;
  }

  refreshSnapshot(): GameSnapshot {
    for (const player of this.game.getPlayers())
      this.outcomeStats.set(player.id, {
        score: player.snake.score,
        length: player.snake.bodySegments.length,
      });
    return this.emitSnapshot(true);
  }

  onSnapshot(handler: SnapshotHandler, playerId = this.localPlayerId): () => void {
    this.snapshotHandlers.set(handler, playerId);
    handler(this.getSnapshot(playerId));
    return () => {
      this.snapshotHandlers.delete(handler);
    };
  }

  onEvent(handler: EventHandler): () => void {
    this.eventHandlers.add(handler);
    return () => {
      this.eventHandlers.delete(handler);
    };
  }

  async save(): Promise<void> {
    const data = this.captureCheckpoint();
    await this.writeCheckpoint(data);
  }

  private checkpointWrites: Promise<void> = Promise.resolve();
  private checkpointProjection: { source: GameSaveData; view: HostedCheckpointSummary } | null =
    null;

  private publicCheckpoint(): HostedCheckpointSummary | null {
    if (!this.checkpoint) return null;
    if (this.checkpointProjection?.source !== this.checkpoint) {
      const { timestamp, score, worldGeneration } = this.checkpoint;
      this.checkpointProjection = {
        source: this.checkpoint,
        view: { timestamp, score, seed: worldGeneration?.seed },
      };
    }
    return this.checkpointProjection.view;
  }

  private captureCheckpoint(): GameSaveData {
    const data = this.game.runForPlayer(this.localPlayerId, () => this.game.getSaveData());
    if (this.hosted)
      data.hosted = {
        schemaVersion: 1,
        primaryClaimed: this.primaryClaimed,
        resumeDigests: Object.fromEntries(this.resumeDigests),
        players: this.game
          .getPlayers()
          .filter((player) => player.id !== 'debug-player-2')
          .map((player) => ({
            ...this.game.capturePlayerCheckpoint(player.id),
            alive: this.retainedPlayers.get(player.id) ?? player.alive,
          })),
        rooms: this.game.captureHostedRooms(),
      };
    return copyGameCheckpoint(data);
  }

  private writeCheckpoint(data: GameSaveData): Promise<void> {
    const write = this.checkpointWrites.then(async () => {
      await this.saveStore.save(this.saveSlotId, data);
      this.checkpoint = data;
      this.markNetworkDirty();
    });
    this.checkpointWrites = write.catch(() => {});
    return write;
  }

  /**
   * Applies a checkpoint through the canonical load: game state, pending
   * choices, movement revisions, and every view reset the world owes a
   * freshly loaded run. Shared by the async command path (store-backed) and
   * the synchronous runtime contract (checkpoint mirror).
   */
  private applyLoadedCheckpoint(
    data: GameSaveData,
    getReligionChoice?: () => ChoiceWithMods | undefined,
    getClassChoice?: () => ChoiceWithMods | undefined,
    getBackgroundChoice?: () => ChoiceWithMods | undefined,
  ): boolean {
    if (
      !this.game.loadConnectedCheckpoint(
        data,
        getReligionChoice,
        getClassChoice,
        getBackgroundChoice,
      )
    )
      return false;
    this.publishedMovementRevisions.clear();
    const primaryState = data.hosted?.players.find((player) => player.id === this.localPlayerId);
    if (primaryState) this.game.restorePlayerCheckpoint(primaryState);
    for (const peer of this.connections.values())
      this.game.addConnectedPlayer(peer.playerId, peer.displayName);
    this.checkpoint = structuredClone(data);
    this.resetMovementClock();
    this.progression.clear();
    this.actionElapsed.clear();
    this.houseRestSteps.clear();
    for (const authority of this.turnAuthorities.values()) authority.clear();
    for (const player of this.game.getPlayers())
      this.movementRevisions.set(player.id, (this.movementRevisions.get(player.id) ?? 0) + 1);
    for (const suspension of this.suspended.values()) suspension.eligible = false;
    this.vehicles.reset();
    this.minigames.reset();
    this.archaeology.reset();
    this.interactions.reset();
    for (const playerId of this.playerInteractions.keys())
      this.setPlayerInteraction(playerId, 'playing', 'world-reset');
    this.game.getPlayer(this.localPlayerId)!.alive = !this.retainedPlayers.has(this.localPlayerId);
    for (const id of ['boss', 'action', 'actor', 'bullet', 'hazard']) this.scheduler.resetClock(id);
    this.refreshSnapshot();
    return true;
  }

  /** Bakes pending character-creation choices into a checkpoint. */
  private applySaveChoices(
    data: GameSaveData,
    religionChoice?: ChoiceWithMods,
    classChoice?: ChoiceWithMods,
    backgroundChoice?: ChoiceWithMods,
  ): void {
    if (religionChoice) {
      data.religionId = religionChoice.id;
      data.religionMods = religionChoice.mods;
    }
    if (classChoice) {
      data.classId = classChoice.id;
      data.classMods = classChoice.mods;
    }
    if (backgroundChoice) {
      data.backgroundId = backgroundChoice.id;
      data.backgroundMods = backgroundChoice.mods;
    }
  }

  /** Capture in authority order; disk latency must not hold the simulation queue. */
  async autosave(): Promise<boolean> {
    if (!this.hosted) return false;
    const captured = await this.enqueue(
      async () => ({ write: this.writeCheckpoint(this.captureCheckpoint()) }),
      'autosave:capture',
    );
    await captured.write;
    return true;
  }

  saveGame(
    religionChoice?: ChoiceWithMods,
    classChoice?: ChoiceWithMods,
    backgroundChoice?: ChoiceWithMods,
  ): void {
    // Bounty #33: one pipeline. Capture canonically, bake in the pending
    // choices, publish the checkpoint mirror synchronously (the sync runtime
    // contract demands it), and let the store write settle on the ordered
    // queue every other session mutation uses. The legacy flat slot stays dead.
    const data = this.captureCheckpoint();
    this.applySaveChoices(data, religionChoice, classChoice, backgroundChoice);
    this.checkpoint = data;
    void this.writeCheckpoint(data);
    this.emitSnapshot();
  }

  loadGame(
    getReligionChoice?: () => ChoiceWithMods | undefined,
    getClassChoice?: () => ChoiceWithMods | undefined,
    getBackgroundChoice?: () => ChoiceWithMods | undefined,
  ): boolean {
    // The synchronous runtime contract loads the checkpoint mirror — the
    // same view snapshot.persistence exposes to replicas. The async command
    // path reads the store directly, so durable stores stay authoritative
    // there across processes. Bounty #33: no more legacy flat-slot reads.
    const data = this.checkpoint;
    if (!data) return false;
    return this.applyLoadedCheckpoint(data, getReligionChoice, getClassChoice, getBackgroundChoice);
  }

  hasSaveSync(): boolean {
    // The sync contract mirrors the checkpoint; async hasSave() is the
    // store-honest answer.
    return this.checkpoint !== null;
  }

  clearSaveSync(): void {
    this.checkpoint = null;
    this.checkpointWrites = this.checkpointWrites
      .then(() => this.saveStore.clear(this.saveSlotId))
      .catch(() => {});
  }

  async hasSave(): Promise<boolean> {
    return this.saveStore.has(this.saveSlotId);
  }

  async clearSave(): Promise<void> {
    await this.checkpointWrites;
    await this.saveStore.clear(this.saveSlotId);
    this.checkpoint = null;
  }

  private buildSnapshot(
    detach = true,
    playerId = this.localPlayerId,
    network = false,
    consumeRoomPublish = true,
  ): GameSnapshot {
    if (this.game.getLocalPlayerId() !== playerId) {
      return this.game.runForPlayer(playerId, () =>
        this.buildSnapshot(detach, playerId, network, consumeRoomPublish),
      );
    }
    const startedAt = performance.now();
    let phaseStartedAt = startedAt;
    const phases: Record<string, number> = {};
    const selectorPhases: Record<string, number> = {};
    const markPhase = (name: string): void => {
      const now = performance.now();
      phases[name] = now - phaseStartedAt;
      phaseStartedAt = now;
    };
    const snapshot = this.game.getSnapshot(playerId);
    markPhase('gameSnapshot');
    snapshot.tick = this.getMovementTime();
    snapshot.movementSequence = this.movementSequence;
    if (network || this.hosted) {
      snapshot.replication = this.game.getNetworkRoomView();
      markPhase('roomReplication');
      snapshot.clientState = this.game.getSceneClientState(
        Object.keys(snapshot.replication.roomRevisions),
        (name, durationMs) => {
          selectorPhases[name] = durationMs;
        },
      );
    } else {
      // Local presentation: ship only rooms that changed since the last
      // published snapshot (the player's room always included) so the read
      // replica merges by revision instead of re-hydrating the whole world
      // per step. The first published snapshot for a player carries the full
      // world (a fresh replica needs it) and starts revision tracking.
      const published = this.localRoomRevisions.get(playerId);
      snapshot.replication = this.game.getLocalRoomReplication(published);
      const roomIds = Object.keys(snapshot.replication.roomRevisions);
      snapshot.clientState = this.game.getSceneClientState(
        roomIds.length > 0 ? roomIds : undefined,
      );
      if (consumeRoomPublish) {
        // Track the full revision surface, not just the published subset:
        // rooms skipped as unchanged must stay "seen", or the next snapshot
        // would republish the entire world again.
        this.localRoomRevisions.set(playerId, new Map(this.game.getRoomRevisions()));
      }
    }
    markPhase('sceneSelectors');
    snapshot.forcedEncounter = this.game.getForcedEncounter();
    snapshot.lifecycle = this.game.getPlayer(playerId)?.lifecycle ?? { kind: 'active' };
    if (this.hosted)
      snapshot.serverRules = {
        autosaveIntervalMs: 30000,
        unavailableFeatures: [
          'Starforged Vanguard',
          'Killstreak Arsenal',
          'Radio bonuses',
          'Minecraft',
          'GoPro recording',
          'Home arcade',
          'Transit rides',
        ],
      };
    snapshot.lives = {
      ordinary: this.game.getPlayer(playerId)?.alive ? 1 : 0,
      skill: Number(this.game.getFlag('skills.extraLifeCharges') ?? 0),
      equipmentPhoenix: Number(this.game.getFlag('equipment.phoenixCharges') ?? 0),
      fortitudePhoenix: Number(
        this.game.getFlag<{ charges?: number }>('fortitude.phoenix')?.charges ?? 0,
      ),
      ward: Object.values(this.game.getWardContracts()).reduce(
        (total, count) => total + (count ?? 0),
        0,
      ),
    };
    if (this.manageBasicFeatures)
      snapshot.clientState.flags = Object.fromEntries(
        Object.entries(snapshot.clientState.flags).filter(([key]) => !isGameplayFeedbackKey(key)),
      );
    snapshot.minigame = this.minigames.getView(playerId);
    snapshot.archaeology = this.archaeology.getView(playerId);
    snapshot.persistence = {
      slotId: this.saveSlotId,
      checkpoint: this.canManageWorld(playerId) ? this.publicCheckpoint() : null,
    };
    snapshot.permissions = { manageWorld: this.canManageWorld(playerId) };
    for (const player of Object.values(snapshot.players)) {
      const lifecycle = this.game.getPlayer(player.id)?.lifecycle;
      player.activity =
        lifecycle?.kind === 'creating'
          ? 'creating-character'
          : lifecycle?.kind === 'death'
            ? 'death-encounter'
            : 'playing';
      if (player.id !== playerId && lifecycle && lifecycle.kind !== 'active') player.alive = false;
      player.activeEmoticon = this.expressions.get(player.id)?.id ?? null;
      player.movementRevision = this.movementRevisions.get(player.id) ?? 0;
      if (player.id === playerId)
        player.acknowledgedDirectionSequence = this.directionSequences.get(player.id);
      player.movementIntervalMs = this.movementInterval(player.id);
      player.movementAccumulatorMs = this.manageBasicFeatures
        ? this.movementPhase(player.id)
        : this.legacyActionElapsed;
      player.movementGraceMs = this.turnGrace(player.id);
      player.movementPhaseAtMs = this.getMovementTime();
      player.movementAppliedTurnRevision = this.appliedTurnRevisions.get(player.id);
      if (!network || player.id === playerId)
        player.directionQueue = this.game.getPlayer(player.id)?.snake.directionQueue;
      if (player.id === playerId) {
        player.movementPredictionAllowed =
          !this.suspended.has(player.id) && this.predictionAllowed(player.id);
        player.movementGrid = { ...this.game.config.grid };
      }
    }
    snapshot.connections = Object.fromEntries(this.connections);
    if (network) {
      const connected = new Set([...this.connections.values()].map((peer) => peer.playerId));
      snapshot.players = Object.fromEntries(
        Object.entries(snapshot.players).filter(([id]) => connected.has(id)),
      );
    }
    for (const room of Object.values(snapshot.viewport.rooms)) {
      room.bosses = this.game.getBosses(room.id).map(cloneBossForSnapshot);
    }
    snapshot.ui.paused = this.paused;
    snapshot.ui.interaction = this.interactions.getView(playerId);
    snapshot.ui.playerInteraction = this.playerInteractions.get(playerId) ?? 'playing';
    snapshot.presentation = {
      characterMode: this.game.getCharacterMode(),
      atmosphere: this.game.getAtmosphereForRoom(),
    };

    markPhase('snapshotDecoration');
    const builtMs = performance.now() - startedAt;
    this.performance.build(builtMs);
    const detached = detach ? copyGameSnapshot(snapshot) : snapshot;
    markPhase('snapshotCopy');
    const durationMs = performance.now() - startedAt;
    if (network && durationMs >= 100)
      this.diagnose(
        'session.snapshot-build-breakdown',
        {
          playerId,
          roomId: snapshot.viewport.centerRoomId,
          durationMs,
          phases,
          selectorPhases,
          replicatedRooms: snapshot.clientState?.worldRooms.length ?? 0,
        },
        'warn',
      );
    return detached;
  }

  private snapshotBatchDepth = 0;
  private pendingBatchedSnapshot = false;

  /**
   * Clock steps may fire several times per animation frame; without a batch
   * window each one pays for a full snapshot materialization. The wise old
   * snake counts to one emission per frame and no further.
   */
  beginSnapshotBatch(): void {
    this.snapshotBatchDepth += 1;
  }

  endSnapshotBatch(): void {
    if (this.snapshotBatchDepth === 0) return;
    this.snapshotBatchDepth -= 1;
    if (this.snapshotBatchDepth === 0 && this.pendingBatchedSnapshot) {
      this.pendingBatchedSnapshot = false;
      this.emitSnapshot();
    }
  }

  private emitSnapshot(forceDetach = false, affectedPlayer?: PlayerId): GameSnapshot {
    if (this.snapshotBatchDepth > 0 && !forceDetach) {
      // Coalesce: the flush at the end of the batch window emits once.
      this.pendingBatchedSnapshot = true;
      return this.lastSnapshot;
    }
    const combatResults = this.game.drainCombatResults();
    for (const { playerId, result } of combatResults) {
      this.game.runForPlayer(playerId, () => this.resolvePlayerDeath(result, playerId));
      if (result.status === 'dead') {
        this.game.getPlayer(playerId)!.alive = false;
        this.emit({ type: 'player.died', playerId, reason: result.deathReason ?? 'bullet' });
      }
    }
    this.markNetworkDirty(combatResults.length ? undefined : affectedPlayer);
    this.publishMovementChanges();
    if (this.hosted && this.snapshotHandlers.size === 0) {
      for (const player of this.game.getPlayers()) {
        const previous = this.publishedRooms.get(player.id);
        this.publishedRooms.set(player.id, player.snake.currentRoomId);
        if (previous && previous !== player.snake.currentRoomId)
          this.emit({
            type: 'room.changed',
            playerId: player.id,
            fromRoomId: previous,
            toRoomId: player.snake.currentRoomId,
            head: player.snake.bodySegments[0],
          });
      }
      return forceDetach ? this.buildSnapshot(true) : this.lastSnapshot;
    }
    // Unobserved simulation needs no presentation projection. Public reads refresh it.
    if (!forceDetach && this.snapshotHandlers.size === 0 && this.eventHandlers.size === 0) {
      for (const player of this.game.getPlayers())
        this.publishedRooms.set(player.id, player.snake.currentRoomId);
      return this.lastSnapshot;
    }
    const snapshot = this.buildSnapshot(forceDetach || this.snapshotHandlers.size > 0);
    this.lastSnapshot = snapshot;
    for (const [handler, playerId] of this.snapshotHandlers) {
      // buildSnapshot already detached the local snapshot (handlers.size > 0
      // forces detach), so handing it straight to the handler avoids a
      // second full structuredClone per publication. Other players still get
      // their own detached build.
      handler(playerId === this.localPlayerId ? snapshot : this.buildSnapshot(true, playerId));
    }
    for (const player of Object.values(snapshot.players)) {
      const previous = this.publishedRooms.get(player.id);
      this.publishedRooms.set(player.id, player.roomId);
      if (previous && previous !== player.roomId)
        this.emit({
          type: 'room.changed',
          playerId: player.id,
          fromRoomId: previous,
          toRoomId: player.roomId,
          head: player.body[0],
        });
    }
    return snapshot;
  }

  private readonly announcedDeaths = new Set<PlayerId>();
  private emit(event: GameEvent): void {
    if (event.type === 'player.died') this.archaeology.reset(event.playerId);
    if (this.manageBasicFeatures && event.type === 'player.died') {
      if (this.announcedDeaths.has(event.playerId)) return;
      this.announcedDeaths.add(event.playerId);
    }
    markMultiplayer(this.activeCommandTrace, 'event-generated');
    const sequence = ++this.networkEventSequence;
    const trace = this.activeCommandTrace;
    if (trace) trace.firstEventSequence ??= sequence;
    const timing =
      this.profilingPublications || trace
        ? { generatedAt: multiplayerNow(), correlationId: trace?.id }
        : undefined;
    if (!isImmediateGameEvent(event)) {
      if ('playerId' in event && event.playerId)
        this.networkPlayerEventSequences.set(event.playerId, sequence);
      else this.networkBroadcastEventSequence = sequence;
    }
    for (const handler of this.eventHandlers) {
      handler(event, sequence, timing);
    }
  }

  private awardHostedAchievements(playerId: PlayerId, events: AchievementEvent[]): void {
    const unlocks = evaluateHostedAchievements(
      this.game,
      this.getProgression(playerId).skills,
      events,
    );
    this.markNetworkDirty();
    if (unlocks.length) this.emit({ type: 'achievement.unlocked', playerId, unlocks });
  }

  private publishGameplayOutcome(playerId: PlayerId, action?: ActionOutcome): void {
    if (this.hosted && !action && this.game.getPlayer(playerId)?.alive) {
      const events = drainAchievementEvents(this.game);
      if (events.length) this.awardHostedAchievements(playerId, events);
    }
    const previousEncounterToken = this.game.getForcedEncounter()?.token;
    if (this.game.getPlayer(playerId)?.alive) this.announcedDeaths.delete(playerId);
    else
      this.emit({
        type: 'player.died',
        playerId,
        reason: this.game.getFlag<string>('recent.deathReason') ?? 'bullet',
      });
    if (
      Boolean(this.game.getPlayer(playerId) && isPlayerInWorld(this.game.getPlayer(playerId)!)) &&
      !this.interactions.getView(playerId) &&
      !this.minigames.getView(playerId) &&
      !this.archaeology.getView(playerId)
    )
      this.game.beginAdjacentRandomEncounter();
    const current = { score: this.game.getScore(), length: this.game.getSnakeLength() };
    const previous = this.outcomeStats.get(playerId) ?? current;
    this.outcomeStats.set(playerId, current);
    const delta =
      !action && (previous.score !== current.score || previous.length !== current.length)
        ? {
            scoreBefore: previous.score,
            lengthBefore: previous.length,
            scoreAfter: current.score,
            lengthAfter: current.length,
            head: this.game.getSnakeBody()[0] ?? null,
          }
        : undefined;
    let feedback = this.game.drainGameplayFeedback();
    if (this.hosted && feedback.length > 0) {
      const immediate = feedback.filter(
        ({ key }) => key === 'ui.playerHit' || key === 'ui.playerShot',
      );
      if (immediate.length > 0) {
        this.emit({
          type: 'gameplay.presentation',
          playerId,
          roomId: this.game.getCurrentRoom().id,
          feedback: immediate,
        });
        feedback = feedback.filter(({ key }) => key !== 'ui.playerHit' && key !== 'ui.playerShot');
      }
    }
    if (!action && !delta && feedback.length === 0) {
      if (this.game.getForcedEncounter()?.token !== previousEncounterToken) this.emitSnapshot();
      return;
    }
    this.emitSnapshot();
    this.emit({
      type: 'gameplay.outcome',
      playerId,
      outcome: { sequence: ++this.outcomeSequence, playerId, action, delta, feedback },
    });
  }

  private runClockStep(step: () => StepResult | null): StepResult | null {
    const result = step();
    if (result) this.resolvePlayerDeath(result, this.localPlayerId);
    if (result?.status === 'dead') this.game.getPlayer(this.localPlayerId)!.alive = false;
    this.emitSnapshot();
    if (result && this.eventHandlers.size > 0) {
      this.emitStepEvents(result);
    }
    return result;
  }

  private async runAsyncClockStep(
    step: () => Promise<StepResult | null>,
    playerId = this.localPlayerId,
  ): Promise<StepResult | null> {
    const result = await step();
    if (result) this.resolvePlayerDeath(result, playerId);
    if (result?.status === 'dead') this.game.getPlayer(playerId)!.alive = false;
    this.emitSnapshot();
    if (result && this.eventHandlers.size > 0) {
      this.emitStepEvents(result, playerId);
    }
    return result;
  }

  /** Local presentation owns death choices; the authority owns its movement holds. */
  finishLocalDeathRecovery(): void {
    if (this.manageBasicFeatures) return;
    const playerId = this.localPlayerId;
    this.game.runForPlayer(playerId, () => {
      this.vehicles.abandon();
      this.game.clearDeathInteractionState();
      const player = this.game.getPlayer(playerId);
      if (player && this.game.getPlayerHealth().current > 0) {
        player.alive = true;
        player.lifecycle = { kind: 'active' };
      }
    });
    this.archaeology.reset(playerId);
    this.minigames.reset(playerId);
    this.interactions.remove(playerId);
    this.houseRestSteps.delete(playerId);
    this.setPlayerInteraction(playerId, 'playing', 'death');
    this.turnAuthorities.get(playerId)?.clear();
    this.actionElapsed.delete(playerId);
    this.paused = false;
    this.emitSnapshot();
  }

  private resolvePlayerDeath(result: StepResult, playerId: PlayerId): void {
    if (!this.manageBasicFeatures) return;
    const player = this.game.getPlayer(playerId);
    const previous = player?.lifecycle;
    this.game.runForPlayer(playerId, () => {
      if (this.hosted && result.status === 'dead') {
        const events = drainAchievementEvents(this.game);
        if (events.length) this.awardHostedAchievements(playerId, events);
      }
      this.deaths.resolve(result);
    });
    if (player?.lifecycle?.kind === 'death' && previous !== player.lifecycle) {
      this.emit({ type: 'party.activity', name: player.name, status: 'died' });
      this.archaeology.reset(playerId);
      this.minigames.reset(playerId);
      this.game.runForPlayer(playerId, () => {
        this.vehicles.abandon();
        this.game.clearDeathInteractionState();
      });
      this.interactions.remove(playerId);
      this.houseRestSteps.delete(playerId);
      this.setPlayerInteraction(playerId, 'playing', 'death');
      this.turnAuthorities.get(playerId)?.clear();
      this.actionElapsed.delete(playerId);
      if (!player.lifecycle.encounter.terminal)
        this.emit({ type: 'player.revived', playerId, reason: player.lifecycle.encounter.reason });
    }
  }

  private emitStepEvents(result: StepResult, playerId = this.localPlayerId): void {
    const player = this.game.getPlayer(playerId);
    if (!player) {
      return;
    }
    if (result.status === 'dead') {
      this.emit({
        type: 'player.died',
        playerId,
        reason: result.deathReason ?? 'unknown',
      });
      this.emit({
        type: 'sound.play',
        playerId,
        soundId: 'death',
      });
      this.emit({
        type: 'screen.shake',
        playerId,
        intensity: 0.006,
        durationMs: 220,
      });
    }
    const hasBiteConfirmation =
      this.hosted && this.manageBasicFeatures && result.apple.consumedSpawnId !== undefined;
    if (result.apple.eaten && !hasBiteConfirmation) {
      this.emit({
        type: 'item.picked_up',
        playerId,
        itemId: result.apple.typeId ?? 'apple',
        label: result.apple.typeId ?? 'apple',
      });
      this.emit({
        type: 'sound.play',
        playerId,
        soundId: 'apple.eat',
      });
    }
    for (const quest of result.questsCompleted) {
      this.emit({
        type: 'quest.completed',
        playerId,
        questId: quest.id,
        label: quest.label,
      });
      this.emit({
        type: 'sound.play',
        playerId,
        soundId: 'quest.completed',
      });
    }
  }
}

type SnapshotBossSource = ReturnType<SnakeGame['getBosses']>[number];

function cloneBossForSnapshot(boss: SnapshotBossSource): Boss {
  const pull =
    'pull' in boss && boss.pull
      ? { radius: boss.pull.radius, strength: boss.pull.strength }
      : undefined;
  return {
    ...boss,
    body: boss.body.map((segment) => ({ ...segment })),
    direction: boss.direction ? { ...boss.direction } : { x: 0, y: 1 },
    headCenter: boss.headCenter ? { ...boss.headCenter } : undefined,
    pull,
  };
}
