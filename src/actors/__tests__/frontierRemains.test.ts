import { describe, expect, it } from 'vitest';
import { ActorRegistry } from '../actorRegistry.js';
import { createActorPresence } from '../actorPresence.js';

function makeResident(registry: ActorRegistry) {
  const actor = registry.ensureTownResidentActor({
    residentId: 'frontier-test-resident',
    name: 'Test resident',
    role: 'guard',
    townId: 'frontier-test-town',
    currentRoomId: '0,0,0',
    homeRoomId: '0,0,0',
    workRoomId: '0,0,0',
    postPosition: { x: 3, y: 4 },
    createdAtRoomNumber: 1,
  });
  registry.update(actor.id, (current) => ({
    ...current,
    presence: createActorPresence({ roomId: '0,0,0', position: { x: 3, y: 4 } }),
    inventory: { apple: 1 },
  }));
  return actor.id;
}

describe('frontier remains', () => {
  it('preserves a killed resident and their loot across save and load', () => {
    const registry = new ActorRegistry();
    const id = makeResident(registry);
    registry.update(id, (actor) => ({ ...actor, hostility: 'dead', presence: undefined }));
    const corpse = registry.getByRoom('0,0,0', true).find((actor) => actor.id === id);
    expect(corpse?.remains).toMatchObject({ kind: 'body', inventory: { apple: 1 } });
    expect(registry.getByRoom('0,0,0').some((actor) => actor.id === id)).toBe(false);
    const restored = new ActorRegistry();
    restored.loadSaveData(registry.toSaveData());
    expect(restored.getByRoom('0,0,0', true).find((actor) => actor.id === id)?.remains).toEqual(
      corpse?.remains,
    );
  });

  it('does not move or revive remains when resident state is refreshed', () => {
    const registry = new ActorRegistry();
    const id = makeResident(registry);
    registry.update(id, (actor) => ({ ...actor, hostility: 'dead' }));
    registry.update(id, (actor) => ({
      ...actor,
      currentRoomId: '1,0,0',
      health: { current: 3, max: 3, state: 'healthy' },
      hostility: 'neutral',
      presence: createActorPresence({ roomId: '1,0,0', position: { x: 7, y: 7 } }),
    }));
    const corpse = registry.get(id);
    expect(corpse?.health?.state).toBe('dead');
    expect(corpse?.presence?.roomId).toBe('0,0,0');
    expect(corpse?.presence?.position).toEqual({ x: 3, y: 4 });
    expect(registry.getByRoom('1,0,0', true)).toHaveLength(0);
  });

  it('does not leave a corpse when an actor is eaten', () => {
    const registry = new ActorRegistry();
    const id = makeResident(registry);
    registry.update(id, (actor) => ({
      ...actor,
      hostility: 'dead',
      flags: { ...actor.flags, eaten: true },
    }));
    expect(registry.getByRoom('0,0,0', true).some((actor) => actor.id === id)).toBe(false);
  });
});
