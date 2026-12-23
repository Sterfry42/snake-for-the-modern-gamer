import { physicalOrder } from '../bank/vault.js';
import { validPropertyAction } from '../realty/property.js';
import { validBankAction } from '../bank/bank.js';
import { readOrder } from '../world/settlement.js';
import { validChurchAction } from '../cult/church.js';
import { isRecord } from '../core/saveNormalize.js';
import { ACTOR_INTENTS } from './ActorIntent.js';
import type { ClientCommand, CommandResult } from './ClientCommand.js';
import type { GameEvent } from './GameEvent.js';
import type { GameSnapshot } from './GameSnapshot.js';
import { SPECIAL_STAT_IDS } from '../stats/specialTypes.js';
import { EQUIPMENT_SLOTS } from '../inventory/item.js';
import { isMovementUpdate } from './MovementUpdate.js';

export const GAME_PROTOCOL_VERSION = 7;

export interface CommandSnapshotContext {
  roomId: string;
  movementRevision?: number;
}

export interface CommandMessage {
  type: 'command';
  id: number;
  command: ClientCommand;
  context?: CommandSnapshotContext;
}

export type ServerMessage =
  | { type: 'movementClock'; clientTimeMs: number; serverTimeMs: number }
  | {
      type: 'welcome';
      version: number;
      connectionId: string;
      playerId: string;
      resumeToken: string;
      diagnostics?: boolean;
      snapshot: GameSnapshot;
    }
  | { type: 'snapshot'; snapshot: GameSnapshot }
  | { type: 'movement'; update: import('./MovementUpdate.js').MovementUpdate }
  | { type: 'delta'; delta: import('./SnapshotDelta.js').SnapshotDelta }
  | { type: 'event'; event: GameEvent; sequence?: number }
  | { type: 'result'; id: number; result: CommandResult };

/** Network clients can submit intentions, never method names or arbitrary flags. */
export function isClientCommand(value: unknown): value is ClientCommand {
  if (!isRecord(value) || typeof value.playerId !== 'string') return false;
  switch (value.type) {
    case 'houseAction':
      return (
        validFarmNonce(value.nonce) &&
        validIdentifier(value.contextToken) &&
        ['couch', 'kitchen', 'expand', 'bed', 'plant', 'lamp', 'garden'].includes(
          String(value.kind),
        )
      );
    case 'farmingAction': {
      if (!validFarmNonce(value.nonce) || !validIdentifier(value.contextToken)) return false;
      if (
        value.target !== undefined &&
        (!isRecord(value.target) ||
          typeof value.target.dx !== 'number' ||
          typeof value.target.dy !== 'number' ||
          !Number.isInteger(value.target.dx) ||
          !Number.isInteger(value.target.dy) ||
          Math.abs(value.target.dx) + Math.abs(value.target.dy) > 1)
      )
        return false;
      return (
        [
          'till',
          'water',
          'weed',
          'compost',
          'inspect',
          'refillCan',
          'magicBed',
          'toggleGate',
          'reinforce',
        ].includes(String(value.action)) ||
        (value.action === 'harvest' &&
          (value.confirmed === undefined || typeof value.confirmed === 'boolean') &&
          (value.cropInstanceId === undefined || validIdentifier(value.cropInstanceId))) ||
        (value.action === 'clear' &&
          (value.confirmed === undefined || typeof value.confirmed === 'boolean')) ||
        (value.action === 'plant' && validIdentifier(value.seedItemId))
      );
    }
    case 'territoryAction':
      return (
        validFarmNonce(value.nonce) &&
        validIdentifier(value.contextToken) &&
        (value.action === 'claimCurrentRoom' ||
          value.action === 'designateMunicipalFarm' ||
          (value.action === 'releaseCurrentRoom' && typeof value.confirmed === 'boolean') ||
          ((value.action === 'grant' || value.action === 'revoke') &&
            validIdentifier(value.granteePlayerId) &&
            ['build', 'demolish', 'farm', 'harvest', 'manage'].includes(String(value.permission))))
      );
    case 'farmSellAction':
      return (
        validFarmNonce(value.nonce) &&
        validIdentifier(value.contextToken) &&
        validIdentifier(value.merchantActorId) &&
        validIdentifier(value.itemId) &&
        typeof value.count === 'number' &&
        Number.isSafeInteger(value.count) &&
        value.count > 0 &&
        value.count <= 10000
      );
    case 'deathEncounterAction':
      return (
        validIdentifier(value.encounterId) &&
        typeof value.revision === 'number' &&
        Number.isSafeInteger(value.revision) &&
        value.revision > 0 &&
        ['return', 'continue', 'taunt', 'romance', 'complain'].includes(String(value.choice))
      );
    case 'characterCreationAction':
      return (
        ['faith', 'background', 'class'].includes(String(value.stage)) &&
        validIdentifier(value.optionId)
      );
    case 'emote':
      return validIdentifier(value.emoticonId);
    case 'guildAction':
      return (
        validIdentifier(value.townId) &&
        (value.action === 'fence' ||
          value.action === 'market' ||
          (value.action === 'purchase' && validIdentifier(value.offerId)) ||
          value.action === 'lower-wanted' ||
          (value.action === 'job' && validIdentifier(value.jobId)))
      );
    case 'archaeologyAction':
      return (
        value.action === 'start' ||
        (typeof value.id === 'number' &&
          Number.isSafeInteger(value.id) &&
          value.id > 0 &&
          (value.action === 'swap' ||
            value.action === 'leave' ||
            value.action === 'close' ||
            (value.action === 'move' && isCardinalDirection(value.direction))))
      );
    case 'cosmeticAction': {
      const appearance = value.appearance;
      if (
        !isRecord(appearance) ||
        !validIdentifier(appearance.themeId) ||
        !isRecord(appearance.palette)
      )
        return false;
      const palette = appearance.palette;
      return (
        ['baseColor', 'bellyColor', 'patternColor', 'outlineColor', 'eyeColor'].every(
          (key) => typeof palette[key] === 'string' && /^#[0-9a-f]{6}$/i.test(palette[key]),
        ) &&
        (appearance.renderStyle === 'sprite' || appearance.renderStyle === 'retro-grid') &&
        (appearance.activeHat === null ||
          [
            'cowboy',
            'market-cap',
            'ember-cowl',
            'pearl-crown',
            'dragon-helm',
            'master-broth',
            'unicorn-horn',
            'demon-horns',
          ].some((hat) => hat === appearance.activeHat))
      );
    }
    case 'worldInteraction':
      return (
        [
          'garden',
          'town-grate',
          'open-gate',
          'quest-giver',
          'cave-gift',
          'insult',
          'trainer-equip',
          'trainer-learn',
        ].some((action) => action === value.action) ||
        ((value.action === 'alchemy' || value.action === 'quest-target') &&
          (value.optionId === undefined || validIdentifier(value.optionId))) ||
        (value.action === 'property' && validPropertyAction(value.optionId)) ||
        (value.action === 'bank' &&
          (validBankAction(value.optionId) || physicalOrder(value.optionId))) ||
        (value.action === 'settle' && !!readOrder(value.optionId)) ||
        (value.action === 'church' && validChurchAction(value.optionId)) ||
        (value.action === 'arcane-shrine' &&
          (value.optionId === 'study' || value.optionId === 'meditate')) ||
        (value.action === 'town-bounty' && validIdentifier(value.optionId)) ||
        (value.action === 'town-door' &&
          (value.optionId === undefined || validIdentifier(value.optionId)) &&
          (value.doorAction === undefined ||
            value.doorAction === 'enter' ||
            value.doorAction === 'break-in'))
      );
    case 'datingAction':
      if (
        !validIdentifier(value.actorId) ||
        !Number.isSafeInteger(value.revision) ||
        typeof value.revision !== 'number' ||
        value.revision <= 0
      )
        return false;
      if (value.action === 'start')
        return ['talk', 'flirt', 'date'].some((kind) => kind === value.kind);
      if (value.action === 'choose')
        return value.branchId === undefined || validIdentifier(value.branchId);
      if (value.action === 'gift') return validIdentifier(value.itemId);
      return (
        value.action === 'arrangement' &&
        ['monogamy', 'open-honesty', 'transactional', 'reassure'].some(
          (choice) => choice === value.choice,
        )
      );
    case 'actorAction':
      return (
        validIdentifier(value.actorId) &&
        ACTOR_INTENTS.some((action) => action === value.action) &&
        (value.action === 'begin'
          ? value.includeBark === undefined || typeof value.includeBark === 'boolean'
          : Number.isSafeInteger(value.revision) &&
            typeof value.revision === 'number' &&
            value.revision > 0)
      );
    case 'randomEncounterAction':
      return (
        (value.action === 'accept' || value.action === 'reject') &&
        Number.isSafeInteger(value.token) &&
        typeof value.token === 'number' &&
        value.token > 0
      );
    case 'questDecision':
      return (
        (value.action === 'accept' || value.action === 'reject') && validIdentifier(value.questId)
      );
    case 'playerInteraction':
      return (
        typeof value.mode === 'string' &&
        ['playing', 'manual', 'inventory', 'special', 'dialogue', 'shop', 'paused'].includes(
          value.mode,
        )
      );
    case 'specialShopAction':
      return (
        [
          'ward',
          'goblin-style',
          'goblin-hire',
          'goblin-rod',
          'goblin-quest',
          'goblin-turnin',
          'butcher',
        ].some((action) => action === value.action) &&
        (value.offerId === undefined || validIdentifier(value.offerId)) &&
        (value.actorId === undefined || validIdentifier(value.actorId))
      );
    case 'purchase':
      return (
        validIdentifier(value.actorId) &&
        validIdentifier(value.offerId) &&
        (value.count === undefined ||
          (Number.isSafeInteger(value.count) &&
            Number(value.count) >= 1 &&
            Number(value.count) <= 100))
      );
    case 'farmToolAction':
      return (
        value.action === 'exit' || (value.action === 'step' && isCardinalDirection(value.direction))
      );
    case 'relationshipAction':
      return (
        validIdentifier(value.actorId) &&
        typeof value.choice === 'string' &&
        RELATIONSHIP_CHOICES.has(value.choice)
      );
    case 'questAction':
      return value.action === 'track' && (value.questId === null || validIdentifier(value.questId));
    case 'specialAction':
      return (
        value.action === 'apply' ||
        value.action === 'reset' ||
        (value.action === 'preview' &&
          SPECIAL_STAT_IDS.some((id) => id === value.statId) &&
          (value.delta === -1 || value.delta === 1))
      );
    case 'construction':
      switch (value.action) {
        case 'begin':
          return validIdentifier(value.blueprintId);
        case 'demolish':
          return validIdentifier(value.structureId);
        case 'step':
        case 'face':
          return isCardinalDirection(value.direction);
        case 'claim':
        case 'confirm':
        case 'cancel':
          return true;
        default:
          return false;
      }
    case 'vehicleAction':
      return (
        value.action === 'buyGarageCar' ||
        value.action === 'buyGarageHelicopter' ||
        value.action === 'buyGarageBicycle' ||
        value.action === 'exit' ||
        (value.action === 'enter' && validIdentifier(value.carId)) ||
        (value.action === 'input' &&
          [-1, 0, 1].some((entry) => entry === value.throttle) &&
          [-1, 0, 1].some((entry) => entry === value.steering))
      );
    case 'debugAction':
      return value.action === 'cycleWeather';
    case 'manualStep':
      return value.direction === undefined || isCardinalDirection(value.direction);
    case 'manualReturn':
      return true;
    case 'companionAction':
      return (
        (value.action === 'feed' || value.action === 'release') &&
        validIdentifier(value.companionId)
      );
    case 'minigameAction':
      return value.action === 'start'
        ? value.kind === 'fishing' || value.kind === 'baseball'
        : value.action === 'pull'
          ? [-1, 0, 1].some((direction) => direction === value.direction)
          : value.action === 'swing' || value.action === 'abort';
    case 'inventoryAction':
      if (value.action === 'cook') return validIdentifier(value.recipeId);
      return value.action === 'equip'
        ? validIdentifier(value.itemId)
        : value.action === 'unequip' && EQUIPMENT_SLOTS.some((slot) => slot === value.slot);
    case 'progressionAction':
      if (value.action === 'usePrimary') return true;
      if (value.action === 'bind') return validIdentifier(value.abilityId);
      return value.action === 'purchase'
        ? validIdentifier(value.perkId)
        : value.action === 'cast' && validIdentifier(value.spellId);
    case 'combatAction':
      return (
        (value.action === 'fire' || value.action === 'bomb') &&
        isCardinalDirection(value.direction) &&
        (value.aim === undefined || (value.action === 'fire' && isUnitAim(value.aim))) &&
        (value.aimDistance === undefined ||
          (value.action === 'fire' &&
            typeof value.aimDistance === 'number' &&
            Number.isFinite(value.aimDistance) &&
            value.aimDistance >= 0 &&
            value.aimDistance <= 100)) &&
        (value.presentationId === undefined ||
          (typeof value.presentationId === 'number' &&
            Number.isSafeInteger(value.presentationId) &&
            value.presentationId > 0))
      );
    case 'maneuverAction':
      return value.action === 'equip'
        ? validIdentifier(value.id)
        : value.action === 'activate'
          ? value.direction === undefined || isCardinalDirection(value.direction)
          : value.action === 'digest';
    case 'openActor':
      return (
        typeof value.actorId === 'string' && value.actorId.length > 0 && value.actorId.length <= 256
      );
    case 'selectInteraction':
      return (
        Number.isSafeInteger(value.menuId) &&
        typeof value.menuId === 'number' &&
        value.menuId > 0 &&
        typeof value.optionId === 'string' &&
        value.optionId.length > 0 &&
        value.optionId.length <= 256
      );
    case 'closeInteraction':
      return (
        typeof value.menuId === 'number' && Number.isSafeInteger(value.menuId) && value.menuId > 0
      );
    case 'talkToActor':
      return typeof value.actorId === 'string' && value.actorId.length <= 256;
    case 'setDirection':
    case 'forceDirection': {
      const direction = value.direction;
      return (
        (value.inputSequence === undefined ||
          (typeof value.inputSequence === 'number' &&
            Number.isSafeInteger(value.inputSequence) &&
            value.inputSequence > 0)) &&
        (value.intendedRevision === undefined ||
          (value.type === 'setDirection' &&
            Number.isSafeInteger(value.intendedRevision) &&
            Number(value.intendedRevision) > 0 &&
            Number.isSafeInteger(value.inputSequence) &&
            typeof value.estimatedServerTimeMs === 'number' &&
            Number.isFinite(value.estimatedServerTimeMs) &&
            value.estimatedServerTimeMs >= 0)) &&
        isRecord(direction) &&
        typeof direction.x === 'number' &&
        typeof direction.y === 'number' &&
        Math.abs(direction.x) + Math.abs(direction.y) === 1 &&
        Number.isInteger(direction.x) &&
        Number.isInteger(direction.y)
      );
    }
    case 'useItem':
      return typeof value.itemId === 'string' && value.itemId.length <= 128;
    case 'chooseOption':
      return typeof value.choiceId === 'string' && value.choiceId.length <= 256;
    case 'saveGame':
    case 'loadGame':
      // Creation choices are server state. Do not accept client-supplied modifiers.
      return (
        value.religionChoice === undefined &&
        value.classChoice === undefined &&
        value.backgroundChoice === undefined
      );
    case 'interact':
    case 'restartRun':
    case 'pause':
    case 'resume':
    case 'clearSave':
      return true;
    default:
      return false;
  }
}

const RELATIONSHIP_CHOICES = new Set([
  'talk',
  'flirt',
  'ask-out',
  'date',
  'apologize',
  'boundary',
  'mean',
  'break-up',
  'propose',
  'family',
  'discuss-arrangement',
  'divorce',
  'reassure',
  'explain',
  'plead',
  'fight',
  'run',
  'child-hug',
  'child-catch',
]);

function validIdentifier(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 256;
}

function isUnitAim(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.x === 'number' &&
    typeof value.y === 'number' &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.y) &&
    Math.hypot(value.x, value.y) > 0 &&
    Math.hypot(value.x, value.y) <= 1.000001
  );
}

function isCardinalDirection(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.x === 'number' &&
    typeof value.y === 'number' &&
    Number.isInteger(value.x) &&
    Number.isInteger(value.y) &&
    Math.abs(value.x) + Math.abs(value.y) === 1
  );
}

export function parseCommandMessage(raw: string): CommandMessage | null {
  try {
    return readCommandMessage(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function readCommandMessage(value: unknown): CommandMessage | null {
  if (
    !isRecord(value) ||
    value.type !== 'command' ||
    typeof value.id !== 'number' ||
    !Number.isSafeInteger(value.id) ||
    value.id < 1 ||
    !isClientCommand(value.command)
  )
    return null;
  const context = value.context;
  if (context === undefined) return { type: 'command', id: value.id, command: value.command };
  if (!isRecord(context) || typeof context.roomId !== 'string' || context.roomId.length > 256)
    return null;
  const movementRevision = context.movementRevision;
  if (
    movementRevision !== undefined &&
    (typeof movementRevision !== 'number' ||
      !Number.isSafeInteger(movementRevision) ||
      movementRevision < 0)
  )
    return null;
  return {
    type: 'command',
    id: value.id,
    command: value.command,
    context: { roomId: context.roomId, movementRevision },
  };
}

/** The server is trusted; validate envelope shape before dispatching its payload. */
export function parseServerMessage(raw: string): ServerMessage {
  const value: unknown = JSON.parse(raw);
  if (!isServerMessage(value)) throw new Error('Invalid game server message');
  return value;
}

function isServerMessage(value: unknown): value is ServerMessage {
  if (!isRecord(value)) return false;
  switch (value.type) {
    case 'welcome':
      return (
        value.version === GAME_PROTOCOL_VERSION &&
        typeof value.connectionId === 'string' &&
        typeof value.playerId === 'string' &&
        typeof value.resumeToken === 'string' &&
        isSnapshot(value.snapshot)
      );
    case 'snapshot':
      return isSnapshot(value.snapshot);
    case 'delta':
      return (
        isRecord(value.delta) &&
        isRecord(value.delta.state) &&
        typeof value.delta.state.localPlayerId === 'string' &&
        isRecord(value.delta.viewport) &&
        isRecord(value.delta.viewport.rooms) &&
        isRecord(value.delta.clientState) &&
        isRecord(value.delta.flags) &&
        isRecord(value.delta.flags.set) &&
        Array.isArray(value.delta.flags.removed)
      );
    case 'movement':
      return isMovementUpdate(value.update);
    case 'movementClock':
      return (
        typeof value.clientTimeMs === 'number' &&
        Number.isFinite(value.clientTimeMs) &&
        typeof value.serverTimeMs === 'number' &&
        Number.isFinite(value.serverTimeMs) &&
        value.serverTimeMs >= 0
      );
    case 'event':
      return isRecord(value.event) && typeof value.event.type === 'string';
    case 'result':
      return (
        typeof value.id === 'number' &&
        isRecord(value.result) &&
        typeof value.result.ok === 'boolean'
      );
    default:
      return false;
  }
}

export function copyGameSnapshot(snapshot: GameSnapshot): GameSnapshot {
  // RoomSnapshotCache exposes proxies, which structuredClone cannot copy.
  // A structural pass materializes proxies into plain data in a single walk;
  // JSON.parse(JSON.stringify(...)) serialized the entire world twice per draw.
  const value = materializeJsonValue(snapshot, new Set<object>());
  if (!isSnapshot(value)) throw new Error('Invalid game snapshot');
  return value;
}

/**
 * Deep-copies a JSON-shaped value into plain objects, matching
 * JSON.parse(JSON.stringify(value)) semantics for the snapshot contract:
 * own enumerable string keys only, undefined/function values dropped,
 * non-finite numbers become null, toJSON() is honored, cycles throw.
 * Proxies (RoomSnapshotCache room views) read through their traps and
 * land as plain data, so detached snapshots never alias live world state.
 */
function materializeJsonValue(value: unknown, seen: Set<object>): unknown {
  if (value === null) return null;
  switch (typeof value) {
    case 'string':
    case 'boolean':
      return value;
    case 'number':
      return Number.isFinite(value) ? value : null;
    case 'bigint':
      // JSON.stringify rejects BigInt; keep the round-trip contract identical.
      throw new Error('Invalid game snapshot');
    case 'function':
    case 'symbol':
      return undefined;
  }
  const object = value as object;
  if (seen.has(object)) throw new Error('Invalid game snapshot');
  const withToJSON = object as { toJSON?: () => unknown };
  if (typeof withToJSON.toJSON === 'function')
    return materializeJsonValue(withToJSON.toJSON(), seen);
  if (Array.isArray(object)) {
    seen.add(object);
    const copied: unknown[] = new Array(object.length);
    for (let index = 0; index < object.length; index += 1) {
      const element = object[index];
      copied[index] = element === undefined ? null : materializeJsonValue(element, seen);
    }
    seen.delete(object);
    return copied;
  }
  seen.add(object);
  const copied: Record<string, unknown> = {};
  for (const key of Object.keys(object)) {
    const child = (object as Record<string, unknown>)[key];
    if (child === undefined || typeof child === 'function') continue;
    copied[key] = materializeJsonValue(child, seen);
  }
  seen.delete(object);
  return copied;
}

function isSnapshot(value: unknown): value is GameSnapshot {
  return (
    isRecord(value) &&
    typeof value.tick === 'number' &&
    typeof value.localPlayerId === 'string' &&
    isRecord(value.players) &&
    isRecord(value.ui) &&
    isRecord(value.viewport) &&
    isRecord(value.viewport.rooms) &&
    typeof value.viewport.centerRoomId === 'string'
  );
}

function validFarmNonce(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
