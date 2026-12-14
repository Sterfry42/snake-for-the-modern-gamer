import { describe, expect, it } from 'vitest';
import { AnimalManager } from '../animalManager.js';
import { ActorSystem } from '../../actors/actorSystem.js';
import { createRng } from '../../core/rng.js';

describe('companion identity across rooms', () => {
  it('preserves the restored Actor ID during physical transfer', () => {
    const manager = new AnimalManager({ cols: 32, rows: 24, cell: 24 }, createRng('companion'));
    const actorId = 'animal:0,0,0:animal-12';
    manager.restoreTamedAnimals('cave:0,0,0:0', [{ id: 'animal-12', type: 'fox', actorId }], {
      x: 8,
      y: 8,
    });
    manager.transferTamedAnimals('cave:0,0,0:0', '1,0,0', { x: 8, y: 8 });
    expect(manager.getAnimalsInRoom('cave:0,0,0:0')).toHaveLength(0);
    expect(manager.getAnimalsInRoom('1,0,0')).toEqual([
      expect.objectContaining({ actorId, id: 'animal-12', isTamed: true }),
    ]);
  });

  it('moves a pet record instead of maintaining a wildlife Actor in the old room', () => {
    const actors = new ActorSystem();
    const args = { animalId: 'animal-12', animalType: 'fox' as const, animalName: 'Fox' };
    const wild = actors.registry.ensureAnimalActor({ ...args, roomId: '0,0,0' });
    const pet = actors.registry.ensureAnimalActor({
      ...args,
      actorId: wild.id,
      roomId: '1,0,0',
      isTamed: true,
    });
    expect(pet.id).toBe(wild.id);
    expect(pet.role).toBe('pet');
    expect(pet.schedule).toBeUndefined();
    expect(pet.goal).toBeUndefined();
    expect(actors.getActorsInRoom('0,0,0')).toHaveLength(0);
    expect(actors.getActorsInRoom('1,0,0')).toEqual([pet]);
  });
});
