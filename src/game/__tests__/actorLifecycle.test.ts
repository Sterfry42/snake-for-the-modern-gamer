import { describe, expect, it } from 'vitest';
import { createActorPresence } from '../../actors/actorPresence.js';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { SnakeGame } from '../snakeGame.js';

function createGame(): SnakeGame {
  return new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
}

describe('Actor simulation lifecycle', () => {
  it('keeps room, minimap-provider, actor, debug, and save reads actor-pure', () => {
    const game = createGame();
    game.getActorSystem().registry.ensureTownResidentActor({
      residentId: 'nina',
      name: 'Nina',
      role: 'guard',
      townId: 'eastmere',
      currentRoomId: game.getCurrentRoom().id,
    });
    const before = JSON.stringify(game.getActorSystem().toSaveData());

    for (let index = 0; index < 100; index += 1) {
      game.getRoom('0,0,0');
      game.getRoom('1,0,0');
      game.getActorsInCurrentRoom();
      game.getDebugSnapshot();
      game.getSaveData();
    }

    expect(JSON.stringify(game.getActorSystem().toSaveData())).toBe(before);
    expect(game.getActorSystem().getTickCount()).toBe(0);
  });

  it('interrupts a stationary civilian cooldown immediately when a hostile actor approaches', () => {
    const game = createGame();
    const registry = game.getActorSystem().registry;
    const room = game.getCurrentRoom();
    let lane: { x: number; y: number } | undefined;
    for (let y = 2; y < room.layout.length - 2 && !lane; y++) {
      for (let x = 2; x + 5 < room.layout[y]!.length - 2; x++) {
        if (
          room.layout[y]!.slice(x, x + 6) === '......' &&
          !game.getSnakeBody().some((cell) => cell.y === y && cell.x >= x && cell.x < x + 6)
        ) {
          lane = { x, y };
          break;
        }
      }
    }
    if (!lane) throw new Error('Expected a clear civilian flight lane');
    const civilian = registry.ensureTownResidentActor({
      residentId: 'flight-civilian',
      name: 'Fisher',
      role: 'fisher',
      townId: 'flight-town',
      currentRoomId: room.id,
    });
    const bandit = registry.ensureTownResidentActor({
      residentId: 'flight-bandit',
      name: 'Attacker',
      role: 'guard',
      townId: 'flight-town',
      currentRoomId: room.id,
    });
    const position = { x: lane.x + 3, y: lane.y };
    registry.update(civilian.id, (actor) => ({
      ...actor,
      presence: createActorPresence({ roomId: room.id, position, stationary: true }),
    }));
    registry.update(bandit.id, (actor) => ({
      ...actor,
      role: 'bandit',
      factionId: 'bandits',
      hostility: 'hostile',
      presence: createActorPresence({ roomId: room.id, position: lane! }),
      goal: {
        kind: 'attackActor',
        priority: 90,
        roomId: room.id,
        targetActorId: civilian.id,
        reason: 'faction-conflict',
      },
    }));
    game['storeNpcBody']({
      relationshipId: 'flight-civilian',
      actorId: civilian.id,
      roomId: room.id,
      position,
      anchor: position,
      stationary: true,
      wanderRadius: 0,
      moveCooldown: 999,
    });
    game['tickNpcBodies'](room);
    game['tickNpcBodies'](room);
    const escaped = registry.get(civilian.id)?.presence?.position;
    expect(escaped).toBeDefined();
    expect(Math.abs(escaped!.x - lane.x) + Math.abs(escaped!.y - lane.y)).toBeGreaterThan(3);
  });

  it('previews a sword attack without changing the actor or save state', () => {
    const game = createGame();
    const registry = game.getActorSystem().registry;
    const roomId = game.getCurrentRoom().id;
    const guard = registry.ensureTownResidentActor({
      residentId: 'sword-guard',
      name: 'Guard',
      role: 'guard',
      townId: 'eastmere',
      currentRoomId: roomId,
    });
    registry.update(guard.id, (actor) => ({
      ...actor,
      presence: createActorPresence({ roomId, position: { x: 3, y: 3 } }),
    }));
    const before = JSON.stringify(game.getActorSystem().toSaveData());

    expect(game.previewActorSwordAttack(guard.id, { x: 4, y: 3 })).not.toBeNull();
    expect(JSON.stringify(game.getActorSystem().toSaveData())).toBe(before);
  });

  it('does not swing at an actor in another room', () => {
    const game = createGame();
    const registry = game.getActorSystem().registry;
    const roomId = game.getCurrentRoom().id;
    const guard = registry.ensureTownResidentActor({
      residentId: 'sword-guard',
      name: 'Guard',
      role: 'guard',
      townId: 'eastmere',
      currentRoomId: roomId,
    });
    const target = registry.ensureTownResidentActor({
      residentId: 'remote-target',
      name: 'Target',
      role: 'guard',
      townId: 'westmere',
      currentRoomId: '1,0,0',
    });
    registry.update(guard.id, (actor) => ({
      ...actor,
      presence: createActorPresence({ roomId, position: { x: 3, y: 3 } }),
    }));
    registry.update(target.id, (actor) => ({
      ...actor,
      presence: createActorPresence({ roomId: '1,0,0', position: { x: 4, y: 3 } }),
    }));
    const before = JSON.stringify(game.getActorSystem().toSaveData());

    expect(game.resolveActorSwordAttackAgainstActor(guard.id, target.id)).toBeNull();
    expect(JSON.stringify(game.getActorSystem().toSaveData())).toBe(before);
  });

  it('dispatches an equipped Iron Sabre through the authoritative fire action with a cooldown', () => {
    const game = createGame();
    game.addItem('weapon-iron-sabre');
    expect(game.getInventory().equip('weapon-iron-sabre')).toBe(true);
    expect(game.hasPlayerMeleeEquipped()).toBe(true);
    game.setFlag('timeMs', 0);

    expect(game.firePlayerShot({ x: 1, y: 1 })).toBe(false);
    expect(game.firePlayerShot({ x: 1, y: 0 })).toBe(true);
    expect(game.getFlag('ui.playerShot')).toMatchObject({ style: 'sword' });
    expect(game.firePlayerShot({ x: 1, y: 0 })).toBe(false);
    game.setFlag('timeMs', 2_000);
    expect(game.firePlayerShot({ x: 1, y: 0 })).toBe(true);
  });

  it('damages an enemy in the actual sword footprint using the melee modifier', () => {
    const game = createGame();
    game.addItem('weapon-iron-sabre');
    expect(game.getInventory().equip('weapon-iron-sabre')).toBe(true);
    const roomId = game.getCurrentRoom().id;
    const directions = [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ];
    let chosen: { direction: { x: number; y: number }; cell: { x: number; y: number } } | undefined;
    for (const [index, direction] of directions.entries()) {
      game.setFlag('timeMs', index * 2_000);
      expect(game.firePlayerShot(direction)).toBe(true);
      const cell = game.getFlag<{ cells: { x: number; y: number }[] }>('ui.playerShot')?.cells[0];
      if (cell) {
        chosen = { direction, cell };
        break;
      }
    }
    if (!chosen) throw new Error('Expected a reachable sword cell in the starting room');
    const enemy = game.spawnDuelistForTest(roomId, chosen.cell, {
      id: 'sabre-test-enemy',
      hearts: 20,
    });
    game.setFlag('timeMs', 10_000);

    expect(game.firePlayerShot(chosen.direction)).toBe(true);
    expect(game.getEnemies(roomId).find((entry) => entry.id === enemy.id)?.currentHearts).toBe(
      20 - Math.max(1, 2 + game.getSpecialGameplayModifiers().meleeDamageBonus),
    );
  });

  it('damages a faction target on projectile contact, not when the firearm is fired', () => {
    const game = createGame();
    const registry = game.getActorSystem().registry;
    const room = game.getCurrentRoom();
    const source = registry.ensureTownResidentActor({
      residentId: 'ranged-source',
      name: 'Shooter',
      role: 'resident',
      townId: 'eastmere',
      currentRoomId: room.id,
    });
    const target = registry.ensureTownResidentActor({
      residentId: 'ranged-target',
      name: 'Target',
      role: 'resident',
      townId: 'westmere',
      currentRoomId: room.id,
    });
    const occupied = new Set([
      ...game.getSnakeBody().map((cell) => `${cell.x},${cell.y}`),
      ...registry
        .getByRoom(room.id)
        .flatMap((actor) =>
          actor.presence ? [`${actor.presence.position.x},${actor.presence.position.y}`] : [],
        ),
    ]);
    let lane: { x: number; y: number } | undefined;
    for (let y = 1; y < room.layout.length - 1 && !lane; y++) {
      const row = room.layout[y]!;
      for (let x = 1; x + 4 < row.length - 1; x++) {
        if (row.slice(x, x + 5) !== '.....') continue;
        if (
          Array.from({ length: 5 }, (_, offset) => occupied.has(`${x + offset},${y}`)).some(Boolean)
        )
          continue;
        lane = { x, y };
        break;
      }
    }
    if (!lane) throw new Error('Expected an unoccupied five-tile lane in the starting room');
    const { x, y } = lane;
    registry.update(source.id, (actor) => ({
      ...actor,
      presence: createActorPresence({ roomId: room.id, position: { x, y } }),
      goal: { kind: 'attackActor', priority: 100, targetActorId: target.id, roomId: room.id },
    }));
    registry.update(target.id, (actor) => ({
      ...actor,
      presence: createActorPresence({ roomId: room.id, position: { x: x + 4, y } }),
    }));
    const before = registry.get(target.id)?.health?.current;
    expect(before).toBe(3);
    expect(game.tryActorFactionAttack(source.id, target.id, room.id)).toBe(true);
    expect(registry.get(target.id)?.health?.current).toBe(before);
    expect(game.getEnemyBullets(room.id)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actorShot: { sourceActorId: source.id, targetActorId: target.id },
        }),
      ]),
    );
    game.bulletClockStep();
    expect(registry.get(target.id)?.health?.current).toBe(before);
    game.bulletClockStep();
    expect(registry.get(target.id)?.health?.current).toBe(2);
    expect(registry.get(target.id)?.playerHostility).toEqual(target.playerHostility);
  });

  it('publishes autonomous defeat events without changing player karma', () => {
    const game = createGame();
    const registry = game.getActorSystem().registry;
    const roomId = game.getCurrentRoom().id;
    const witness = registry.ensureTownResidentActor({
      residentId: 'autonomous-witness',
      name: 'Witness',
      role: 'resident',
      townId: 'eastmere',
      currentRoomId: roomId,
    });
    const karma = game.getKarmaView();
    const event = game.emitWorldEvent({
      type: 'enemy-defeated',
      roomId,
      sourceActorId: 'actor:bandit',
      targetActorIds: ['actor:guard'],
      witnessActorIds: [witness.id],
      severity: 42,
      loudness: 20,
      tags: ['combat', 'actor-vs-actor', 'faction'],
      summary: 'A bandit defeated a guard.',
    });
    expect(game.getRecentWorldRumors().some((rumor) => rumor.eventId === event.id)).toBe(true);
    expect(
      registry
        .get(witness.id)
        ?.memory.some((memory) => memory.eventId === event.id && memory.source === 'witnessed'),
    ).toBe(true);
    expect(game.getKarmaView()).toEqual(karma);
  });

  it('relays a witnessed incident to new listeners without replacing its origin event', () => {
    const game = createGame();
    const room = game.getCurrentRoom();
    const registry = game.getActorSystem().registry;
    const create = (name: string) =>
      registry.ensureTownResidentActor({
        residentId: name,
        name,
        role: 'resident',
        townId: 'eastmere',
        currentRoomId: room.id,
      });
    const witness = create('relay-witness');
    const listener = create('relay-listener');
    const third = create('relay-third');
    const event = game.emitWorldEvent({
      type: 'enemy-defeated',
      roomId: room.id,
      sourceActorId: 'actor:bandit',
      targetActorIds: ['actor:guard'],
      witnessActorIds: [witness.id],
      severity: 42,
      loudness: 20,
      tags: ['combat', 'actor-vs-actor', 'faction'],
      summary: 'A bandit defeated a guard.',
    });
    const source = registry.get(witness.id)!;
    const memory = source.memory.find((entry) => entry.eventId === event.id)!;
    game['shareActorGossip'](room, source, listener.id, memory);
    const heard = registry.get(listener.id)!;
    const relay = heard.memory.find(
      (entry) => entry.eventId === event.id && entry.source === 'heard',
    );
    expect(relay?.summary).toBe(memory.summary);
    game['shareActorGossip'](room, heard, third.id, relay!);
    expect(
      registry
        .get(third.id)
        ?.memory.some((entry) => entry.eventId === event.id && entry.source === 'heard'),
    ).toBe(true);
    expect(
      game['rumors'].getAll().find((rumor) => rumor.sourceEventId === event.id)?.knownByActorIds,
    ).toEqual(expect.arrayContaining([witness.id, listener.id, third.id]));
    game['shareActorGossip'](room, source, listener.id, memory);
    expect(
      registry.get(listener.id)?.memory.filter((entry) => entry.eventId === event.id),
    ).toHaveLength(1);
  });

  it('previews Longshot aim without firing or spending a combat cooldown', () => {
    const game = createGame();
    game.addItem('weapon-sniper');
    expect(game.getInventory().equip('weapon-sniper')).toBe(true);
    const room = game.getCurrentRoom();
    const before = game.getFlag('combat.firearmReadyAtMs');
    const bullets = game.getEnemyBullets(room.id).length;
    const preview = game.previewLongshotAim({ x: 1, y: 0 });
    for (const { roomId, position } of preview.cells) {
      const tile = game.getRoom(roomId).layout[position.y]?.[position.x];
      expect(tile).toBeDefined();
      expect(['#', '%']).not.toContain(tile);
    }
    expect(game.previewLongshotAim({ x: Infinity, y: 0 }).cells).toEqual([]);
    expect(game.getFlag('combat.firearmReadyAtMs')).toEqual(before);
    expect(game.getEnemyBullets(room.id)).toHaveLength(bullets);
  });

  it('advances exactly once per explicit Actor clock call regardless of intervening reads', async () => {
    const game = createGame();

    for (let index = 0; index < 10; index += 1) {
      for (let read = 0; read < 25; read += 1) {
        game.getRoom(`${read % 3},${Math.floor(read / 3) % 3},0`);
        game.getActorsInCurrentRoom();
      }
      await game.actorClockStep(100);
    }

    expect(game.getActorSystem().getTickCount()).toBe(10);
  });
});
