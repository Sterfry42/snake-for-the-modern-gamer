import { isRecord } from '../core/saveNormalize.js';
import type { GameSnapshot } from './GameSnapshot.js';
import type { MovementPlayer } from './MovementUpdate.js';
import type { GameEvent } from './GameEvent.js';

const events = [
  'command-sent',
  'result-received',
  'state-received',
  'presentation',
  'outcome-received',
] as const;
export type GameplayTraceEvent = (typeof events)[number];
const numericFields = [
  'clientTimeMs',
  'clientWallTimeMs',
  'sequence',
  'requestId',
  'inputX',
  'inputY',
  'inputSequence',
  'intendedRevision',
  'estimatedServerTimeMs',
  'elapsedMs',
  'tick',
  'epoch',
  'movementSequence',
  'revision',
  'acknowledgedInput',
  'headX',
  'headY',
  'directionX',
  'directionY',
  'length',
  'score',
  'presentedX',
  'presentedY',
  'appleX',
  'appleY',
  'appleDistance',
  'correctionTiles',
  'correctionCount',
  'outcomeSequence',
] as const;
const textFields = [
  'resultStatus',
  'commandType',
  'roomId',
  'presentedRoomId',
  'appleType',
  'appleContact',
  'correctionReason',
  'appleOutcome',
] as const;
export type GameplayTraceFields = Partial<
  Record<(typeof numericFields)[number], number> & Record<(typeof textFields)[number], string>
>;
export interface ClientGameplayTrace {
  type: 'gameplayTrace';
  event: GameplayTraceEvent;
  fields: GameplayTraceFields;
}

/** Deliberately separate from operational diagnostics: opt-in, bounded, untrusted gameplay observations. */
export function parseClientGameplayTrace(raw: string): ClientGameplayTrace | null {
  if (raw.length > 4096) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || value.type !== 'gameplayTrace' || !isRecord(value.fields)) return null;
    const event = events.find((candidate) => candidate === value.event);
    if (!event) return null;
    const fields: GameplayTraceFields = {};
    for (const key of numericFields) {
      const item = value.fields[key];
      if (item === undefined) continue;
      if (typeof item !== 'number' || !Number.isFinite(item) || Math.abs(item) > 1e15) return null;
      fields[key] = item;
    }
    for (const key of textFields) {
      const item = value.fields[key];
      if (item === undefined) continue;
      if (typeof item !== 'string' || !/^[a-zA-Z0-9_.:, /-]{0,96}$/.test(item)) return null;
      fields[key] = item;
    }
    return { type: 'gameplayTrace', event, fields };
  } catch {
    return null;
  }
}

export function movementTraceFields(player: MovementPlayer): GameplayTraceFields {
  return {
    roomId: player.roomId,
    headX: player.body[0]?.x,
    headY: player.body[0]?.y,
    directionX: player.direction.x,
    directionY: player.direction.y,
    length: player.body.length,
    score: player.score,
    revision: player.movementRevision,
    acknowledgedInput: player.acknowledgedDirectionSequence,
  };
}

export function snapshotTraceFields(snapshot: GameSnapshot): GameplayTraceFields {
  const player = snapshot.players[snapshot.localPlayerId];
  if (!player) return { tick: snapshot.tick };
  const apple = snapshot.viewport.rooms[player.roomId]?.apples;
  const head = player.body[0];
  return {
    ...movementTraceFields(player),
    tick: snapshot.tick,
    epoch: snapshot.replication?.epoch,
    movementSequence: snapshot.movementSequence,
    appleX: apple?.position.x,
    appleY: apple?.position.y,
    appleType: apple?.typeId,
    appleDistance:
      apple && head
        ? Math.abs(head.x - apple.position.x) + Math.abs(head.y - apple.position.y)
        : undefined,
  };
}

export function outcomeTraceFields(event: GameEvent): GameplayTraceFields | null {
  if (event.type !== 'gameplay.outcome' || !event.outcome.action) return null;
  const action = event.outcome.action;
  return {
    outcomeSequence: event.outcome.sequence,
    roomId: action.roomId,
    headX: action.head?.x,
    headY: action.head?.y,
    score: action.scoreAfter,
    length: action.lengthAfter,
    appleOutcome: action.apple.eaten
      ? 'eaten'
      : action.apple.stateChanged
        ? 'changed'
        : 'unchanged',
    appleType: action.apple.typeId,
  };
}
