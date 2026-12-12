import type { Actor, ActorPresence } from '../../actors/actorTypes.js';
import type { LayerEntrance } from '../../layers/layerTypes.js';
import { isSolidTile } from '../../world/tiles.js';
import { isTownBuildingExterior } from '../../world/town.js';
import type { RoomSnapshot } from '../../world/types.js';
import type { HeadlessScenario } from './headlessScenario.js';

export interface ScenarioActorOptions {
  id: string;
  name: string;
  role: 'resident' | 'shopkeeper' | 'guard' | 'thief';
  roomId?: string;
  position?: { x: number; y: number };
  factionId?: string;
  homeRoomId?: string;
  workRoomId?: string;
}

export interface ScenarioEnemyActorOptions {
  id: string;
  name?: string;
  encounterKind?: 'goblin' | 'duelist' | 'npc-hostile' | 'bandit';
  roomId?: string;
  position?: { x: number; y: number };
  currentHearts?: number;
  maxHearts?: number;
}

export function ensureScenarioActor(
  scenario: HeadlessScenario,
  options: ScenarioActorOptions,
): Actor {
  const roomId = options.roomId ?? scenario.currentRoom().id;
  const position = options.position ?? { x: 10, y: 10 };
  const actor = scenario.game.getActorSystem().registry.ensureTownResidentActor({
    actorId: options.id,
    residentId: options.id,
    name: options.name,
    role: options.role === 'thief' ? 'resident' : options.role,
    factionId: options.factionId ?? defaultFactionForRole(options.role),
    townId: 'headless-town',
    currentRoomId: roomId,
    homeRoomId: options.homeRoomId ?? roomId,
    workRoomId: options.workRoomId ?? roomId,
    postPosition: position,
  });
  const presence: ActorPresence = {
    roomId,
    position,
    anchor: position,
    materialized: true,
  };
  scenario.placeActor(actor.id, presence, 'fixture-place-actor');
  if (options.role === 'thief') {
    return (
      scenario.game.getActorSystem().registry.update(actor.id, (current) => ({
        ...current,
        kind: 'criminal',
        role: 'thief',
        factionId: options.factionId ?? defaultFactionForRole(options.role),
        brainId: 'thief',
        flags: { ...current.flags, scenarioRole: 'thief' },
      })) ?? actor
    );
  }
  return scenario.actor(actor.id);
}

export function ensureScenarioEnemyActor(
  scenario: HeadlessScenario,
  options: ScenarioEnemyActorOptions,
): Actor {
  const roomId = options.roomId ?? scenario.currentRoom().id;
  const position = options.position ?? { x: 10, y: 10 };
  const encounterKind = options.encounterKind === 'bandit' ? undefined : options.encounterKind;
  const actor = scenario.game.getActorSystem().registry.ensureEnemyActor({
    actorId: options.id,
    enemyId: options.id,
    roomId,
    name: options.name,
    encounterKind,
    currentHearts: options.currentHearts,
    maxHearts: options.maxHearts,
  });
  const presence: ActorPresence = {
    roomId,
    position,
    anchor: position,
    materialized: true,
  };
  scenario.placeActor(actor.id, presence, 'fixture-place-enemy-actor');
  return scenario.actor(actor.id);
}

export function firstWalkableTile(
  scenario: HeadlessScenario,
  roomId = scenario.currentRoom().id,
): { x: number; y: number } {
  const room = scenario.getRoom(roomId);
  for (let y = 1; y < room.layout.length - 1; y += 1) {
    for (let x = 1; x < (room.layout[0]?.length ?? 0) - 1; x += 1) {
      const tile = room.layout[y]?.[x];
      if (tile !== '#' && tile !== '%' && tile !== 'x' && tile !== 'h' && tile !== 'u') {
        return { x, y };
      }
    }
  }
  throw new Error(`No walkable tile found in room ${roomId}.`);
}

export function offsetPosition(position: { x: number; y: number }, dx: number, dy: number) {
  return { x: position.x + dx, y: position.y + dy };
}

interface TownDoorSearch {
  templateId?: LayerEntrance['templateId'];
  radius?: number;
  includeLocked?: boolean;
}

export function findGeneratedTownDoor(
  scenario: HeadlessScenario,
  options: TownDoorSearch = {},
): { room: RoomSnapshot; entrance: LayerEntrance } {
  return findGeneratedTownDoors(scenario, options, 1)[0]!;
}

/** Optional services may be several towns away. Visit each district at most once. */
export function findGeneratedTownDoors(
  scenario: HeadlessScenario,
  options: TownDoorSearch,
  count: number,
) {
  const limit = options.radius ?? 48;
  const matches = [];
  for (let radius = 0; radius <= limit; radius++) {
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        if (Math.max(Math.abs(x), Math.abs(y)) !== radius) continue;
        const room = scenario.game.getWorld().getTownDistrictRoom(`${x},${y},0`);
        if (!room?.town) continue;
        for (const entrance of room.layerEntrances ?? []) {
          if (
            entrance.kind !== 'townInterior' ||
            (!options.includeLocked && entrance.locked) ||
            (options.templateId && entrance.templateId !== options.templateId)
          )
            continue;
          matches.push({ room, entrance });
          if (matches.length === count) return matches;
        }
      }
    }
  }
  throw new Error(
    `Found ${matches.length} of ${count} ${options.templateId ?? 'town'} doors within radius ${limit}.`,
  );
}

export function adjacentWalkableTile(
  room: RoomSnapshot,
  target: { x: number; y: number },
): { x: number; y: number } {
  for (const candidate of [
    { x: target.x + 1, y: target.y },
    { x: target.x - 1, y: target.y },
    { x: target.x, y: target.y + 1 },
    { x: target.x, y: target.y - 1 },
    target,
  ]) {
    const tile = room.layout[candidate.y]?.[candidate.x];
    if (
      tile !== undefined &&
      !isSolidTile(tile) &&
      !isTownBuildingExterior(room, candidate.x, candidate.y)
    ) {
      return candidate;
    }
  }
  throw new Error(`No adjacent walkable tile near ${target.x},${target.y} in ${room.id}.`);
}

export function walkableTileAwayFrom(
  scenario: HeadlessScenario,
  roomId: string,
  target: { x: number; y: number },
  minimumDistance: number,
): { x: number; y: number } {
  const room = scenario.getRoom(roomId);
  for (let y = 1; y < room.layout.length - 1; y += 1) {
    for (let x = 1; x < (room.layout[0]?.length ?? 0) - 1; x += 1) {
      const tile = room.layout[y]?.[x];
      const distance = Math.abs(x - target.x) + Math.abs(y - target.y);
      if (
        tile !== undefined &&
        !isSolidTile(tile) &&
        !isTownBuildingExterior(room, x, y) &&
        distance >= minimumDistance
      ) {
        return { x, y };
      }
    }
  }
  throw new Error(`No walkable tile at least ${minimumDistance} from ${target.x},${target.y}.`);
}

function defaultFactionForRole(role: ScenarioActorOptions['role']): string {
  switch (role) {
    case 'guard':
      return 'guards';
    case 'shopkeeper':
      return 'shopkeepers';
    case 'thief':
      return 'thieves-guild';
    case 'resident':
      return 'hearthbound-remnant';
  }
}
