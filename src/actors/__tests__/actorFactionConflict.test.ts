import { describe, expect, it } from 'vitest';
import wolf from '../../animals/definitions/wolf.js';
import possum from '../../animals/definitions/possum.js';
import { actorPrimaryFaction, relationBetweenFactions } from '../../factions/factionRelations.js';
import { createActorFromAnimal, createActorFromTownResident } from '../actorFactory.js';
import { getActorActivityProp } from '../actorActivityProps.js';
import { getAdvancedFirearm } from '../../systems/firearmCatalog.js';
import { createActorPresence, findFactionConflictGoals } from '../actorPresence.js';
import type { Actor } from '../actorTypes.js';

function animalActor(kind: 'wolf' | 'possum', id: string, x: number, y: number): Actor {
  const definition = kind === 'wolf' ? wolf : possum;
  const actor = createActorFromAnimal(
    {
      animalId: id,
      animalType: kind,
      animalName: definition.name,
      roomId: '0,0,0',
      currentHearts: definition.maxHearts,
      maxHearts: definition.maxHearts,
    },
    definition,
  );
  actor.presence = createActorPresence({
    roomId: '0,0,0',
    position: { x, y },
  });
  return actor;
}

describe('guard armory', () => {
  it('assigns stable catalog-backed firearms while preserving sidearms and swords', () => {
    const types = new Set<string>();
    for (let index = 0; index < 200; index++) {
      const args = {
        actorId: `guard:${index}`,
        residentId: `guard:${index}`,
        name: 'Guard',
        role: 'guard' as const,
        townId: 'eastmere',
        currentRoomId: '0,0,0',
      };
      const actor = createActorFromTownResident(args);
      const weapons = actor.combat?.weapons ?? [];
      expect(weapons).toEqual(createActorFromTownResident(args).combat?.weapons);
      expect(weapons.some((weapon) => weapon.id === 'guard-revolver')).toBe(true);
      expect(weapons.some((weapon) => weapon.kind === 'sword')).toBe(true);
      for (const weapon of weapons) {
        const definition = getAdvancedFirearm(weapon.id);
        if (!definition) continue;
        expect(weapon.damage).toBe(definition.damage);
        expect(weapon.range).toBeLessThanOrEqual(definition.range);
        types.add(weapon.id);
        const prop = getActorActivityProp({
          ...actor,
          activity: { kind: 'combat-ranged', source: 'combat' },
          combat: { ...actor.combat!, activeWeaponId: weapon.id },
        });
        expect(prop?.label).toBe(definition.name);
        expect(prop?.kind).not.toBe('bow');
      }
    }
    expect(types).toEqual(new Set(['weapon-shotgun', 'weapon-sniper', 'weapon-machine-gun']));
  });
});

describe('predator and prey faction conflict', () => {
  it('maps animal actors onto the canonical faction table', () => {
    const relation = relationBetweenFactions(
      actorPrimaryFaction(animalActor('wolf', 'wolf:1', 2, 2)),
      actorPrimaryFaction(animalActor('possum', 'possum:1', 5, 5)),
    );
    expect(relation).toBe('hostile');
  });

  it('gives predators a faction-conflict attack goal when prey share the room', () => {
    const wolf = animalActor('wolf', 'wolf:1', 2, 2);
    const possum = animalActor('possum', 'possum:1', 5, 5);
    const updates = findFactionConflictGoals([wolf, possum]);
    const wolfUpdate = updates.find((entry) => entry.actorId === wolf.id);
    expect(wolfUpdate).toBeDefined();
    expect(wolfUpdate?.goal.kind).toBe('attackActor');
    expect(wolfUpdate?.goal.targetActorId).toBe(possum.id);
    expect(wolfUpdate?.goal.reason).toBe('faction-conflict');
  });

  it('normalizes legacy dotted faction ids from old saves', () => {
    const wolf = animalActor('wolf', 'wolf:legacy', 2, 2);
    const possum = animalActor('possum', 'possum:legacy', 5, 5);
    wolf.factionId = 'wildlife.predator';
    possum.factionId = 'wildlife.prey';
    const relation = relationBetweenFactions(
      actorPrimaryFaction(wolf),
      actorPrimaryFaction(possum),
    );
    expect(relation).toBe('hostile');
  });

  it('does not make peaceful prey initiate faction combat', () => {
    const wolf = animalActor('wolf', 'wolf:1', 2, 2);
    const possum = animalActor('possum', 'possum:1', 5, 5);
    expect(
      findFactionConflictGoals([wolf, possum]).some((entry) => entry.actorId === possum.id),
    ).toBe(false);
  });

  it('ignores nonmaterialized and surrendered targets and chooses a living nearby opponent', () => {
    const wolf = animalActor('wolf', 'wolf:1', 2, 2);
    const absent = animalActor('possum', 'possum:absent', 3, 2);
    absent.presence!.materialized = false;
    const surrendered = {
      ...animalActor('possum', 'possum:surrendered', 2, 3),
      hostility: 'surrendering' as const,
    };
    const target = animalActor('possum', 'possum:live', 5, 5);
    expect(
      findFactionConflictGoals([wolf, absent, surrendered, target]).find(
        (u) => u.actorId === wolf.id,
      )?.goal.targetActorId,
    ).toBe(target.id);
  });

  it('ignores prey in other rooms', () => {
    const wolf = animalActor('wolf', 'wolf:1', 2, 2);
    const possum = animalActor('possum', 'possum:1', 5, 5);
    possum.currentRoomId = '1,0,0';
    if (possum.presence) possum.presence.roomId = '1,0,0';
    const updates = findFactionConflictGoals([wolf, possum]);
    expect(updates.find((entry) => entry.actorId === wolf.id)).toBeUndefined();
  });
});
