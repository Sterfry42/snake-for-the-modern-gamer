import { describe, expect, it } from 'vitest';
import { createHeadlessScenario } from '../../test/headless/headlessScenario.js';
import { ensureScenarioActor } from '../../test/headless/scenarioFixtures.js';

describe('Actor journeys and projectile contacts', () => {
  it.each([1, 3])('hits a hostile Actor %i tiles away with one Firebolt', (distance) => {
    const scenario = createHeadlessScenario({ seed: 'actor-firebolt' });
    const { game } = scenario;
    const room = game.getCurrentRoom();
    room.layout = room.layout.map((row) => '.'.repeat(row.length));
    game.placeSnakeBodyAtLocal(room.id, { x: 5, y: 5 }, { x: 1, y: 0 });
    const target = ensureScenarioActor(scenario, {
      id: 'target',
      name: 'Target',
      role: 'resident',
      position: { x: 5 + distance, y: 5 },
    });
    const system = game.getActorSystem();
    system.setPlayerHostility(target.id, 'hostile', 'attack', 1);
    expect(game.castFirebolt()).toEqual({ fired: true, directHit: distance === 1 });
    for (let i = 0; i < 4; i++) game.bulletClockStep();
    expect(system.getActor(target.id)?.health?.current).toBe(2);
  });

  it('restores an active journey and releases its owner on expiry', async () => {
    const scenario = createHeadlessScenario({ seed: 'companion-save' });
    const { game } = scenario;
    const actor = ensureScenarioActor(scenario, {
      id: 'guide',
      name: 'Guide',
      role: 'resident',
      position: { x: 8, y: 6 },
    });
    const runtime = game as unknown as {
      beginTravelCompanion(id: string, roomId: string): boolean;
    };
    expect(runtime.beginTravelCompanion(actor.id, game.getCurrentRoom().id)).toBe(true);
    const journey = game.getFlag<{ actorId: string; expiresAtMs: number }>('npc.travelCompanion');
    expect(journey?.actorId).toBe(actor.id);
    const restored = createHeadlessScenario({ seed: 'companion-save' }).game;
    expect(restored.loadFromSaveData(JSON.parse(JSON.stringify(game.getSaveData())))).toBe(true);
    expect(restored.getFlag('npc.travelCompanion')).toEqual(journey);
    expect(restored.getActorSystem().getActor(actor.id)?.flags.companionPlayerId).toBe(
      restored.getLocalPlayerId(),
    );
    restored.setFlag('timeMs', journey!.expiresAtMs);
    await restored.actorClockStep();
    expect(restored.getFlag('npc.travelCompanion')).toBeUndefined();
    expect(restored.getActorSystem().getActor(actor.id)?.flags.companionPlayerId).toBeUndefined();
  });
});
