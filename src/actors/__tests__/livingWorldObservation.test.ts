import { describe, expect, it } from 'vitest';
import { ActorSystem } from '../actorSystem.js';
import { createBaseActor } from '../actorFactory.js';

describe('living-world observation seams', () => {
  it('processes multiple detailed rooms and advances distant work only once', () => {
    const actors = new ActorSystem();
    const calls: string[] = [];
    const metrics = actors.tick({
      nowMs: 100,
      deltaMs: 100,
      roomNumber: 1,
      loadedRoomId: '0,0,0',
      processLoadedActors: () => {
        calls.push('primary');
        return { actorsMoved: 2 };
      },
      additionalRooms: [
        {
          loadedRoomId: '1,0,0',
          processLoadedActors: () => {
            calls.push('additional');
            return { actorsMoved: 3 };
          },
        },
      ],
      advanceOffscreenActors: () => {
        calls.push('offscreen');
        return 4;
      },
    });
    expect(calls).toEqual(['primary', 'additional', 'offscreen']);
    expect(metrics.actorsMoved).toBe(9);
    expect(actors.getTickCount()).toBe(1);
  });

  it('observes direct registry writes, including removal', () => {
    const actors = new ActorSystem();
    const mutations: string[] = [];
    actors.registry.setMutationSink((before, after) => {
      mutations.push(`${before?.currentRoomId ?? 'absent'}:${after?.currentRoomId ?? 'absent'}`);
    });
    const actor = createBaseActor({
      id: 'observer',
      displayName: 'Observer',
      kind: 'civilian',
      role: 'resident',
      species: 'human',
      thickness: 'thin',
      currentRoomId: '0,0,0',
    });
    actors.registry.upsert(actor);
    actors.registry.update(actor.id, (current) => ({ ...current, currentRoomId: '1,0,0' }));
    actors.registry.remove(actor.id);
    expect(mutations).toEqual(['absent:0,0,0', '0,0,0:1,0,0', '1,0,0:absent']);
  });

  it('observes raw events at emission', () => {
    const actors = new ActorSystem();
    const events: string[] = [];
    actors.events.setEventSink((event) => events.push(event.id));
    const event = actors.emitWorldEvent({
      type: 'farm-raided',
      createdAtRoomNumber: 1,
    });
    expect(events).toEqual([event.id]);
  });
});
