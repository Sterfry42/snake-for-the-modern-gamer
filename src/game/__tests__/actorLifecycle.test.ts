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
