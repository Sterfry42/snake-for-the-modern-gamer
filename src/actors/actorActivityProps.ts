import type { Actor, ActorActivityKind } from './actorTypes.js';

export type ActorActivityPropKind =
  | 'sword'
  | 'bow'
  | 'firearm'
  | 'shotgun'
  | 'rifle'
  | 'machine-gun'
  | 'merchant-bag'
  | 'beer-mug'
  | 'cards'
  | 'map-compass'
  | 'potion-flask'
  | 'firebolt'
  | 'chef-knife'
  | 'training-dumbbell'
  | 'tool'
  | 'shield'
  | 'fishing-rod';

interface ActorActivityProp {
  kind: ActorActivityPropKind;
  textureKey: string;
  anchor: 'bottom-right';
  maxTileWidth: number;
  maxTileHeight: number;
  label: string;
}

const ACTIVITY_PROP_BY_KIND: Partial<Record<ActorActivityKind, ActorActivityPropKind>> = {
  'combat-melee': 'sword',
  'combat-ranged': 'bow',
  'dealing-cards': 'cards',
  drinking: 'beer-mug',
  mapping: 'map-compass',
  alchemy: 'potion-flask',
  cooking: 'chef-knife',
  training: 'training-dumbbell',
  repairing: 'tool',
  merchant: 'merchant-bag',
  guarding: 'shield',
  fishing: 'fishing-rod',
};

const PROP_LABELS: Record<ActorActivityPropKind, string> = {
  sword: 'Melee combat',
  bow: 'Ranged combat',
  firearm: 'Revolver',
  shotgun: 'Scattergun',
  rifle: 'Rifle',
  'machine-gun': 'Machine gun',
  'beer-mug': 'Drinking',
  cards: 'Cards',
  'map-compass': 'Mapping',
  'potion-flask': 'Alchemy',
  firebolt: 'Casting firebolt',
  'chef-knife': 'Cooking',
  'training-dumbbell': 'Training',
  tool: 'Working',
  'merchant-bag': 'Merchant',
  shield: 'Guarding',
  'fishing-rod': 'Fishing',
};

interface ActorSleepMarker {
  kind: 'sleep-zzz';
  textureKey: string;
  anchor: 'above-head';
  label: string;
}

export function getActorActivityProp(actor: Actor): ActorActivityProp | null {
  const action = actor.combat?.specialization?.arcaneWindup;
  if (
    action &&
    actor.health?.state !== 'dead' &&
    actor.health?.state !== 'downed' &&
    actor.hostility !== 'surrendering' &&
    actor.hostility !== 'fleeing'
  ) {
    const kind = action.kind === 'drink' ? 'potion-flask' : 'firebolt';
    return {
      kind,
      textureKey: `actor-activity-prop:${kind}`,
      anchor: 'bottom-right',
      maxTileWidth: 0.5,
      maxTileHeight: 0.5,
      label: action.kind === 'drink' ? 'Drinking potion' : 'Casting firebolt',
    };
  }
  const activity = actor.activity?.kind;
  if (!activity) {
    return null;
  }
  const activeWeapon = actor.combat?.weapons?.find(
    (weapon) => weapon.id === actor.combat?.activeWeaponId,
  );
  const firearmProp: ActorActivityPropKind | undefined =
    activity === 'combat-ranged' && activeWeapon?.kind === 'firearm'
      ? activeWeapon.id === 'weapon-shotgun'
        ? 'shotgun'
        : activeWeapon.id === 'weapon-sniper'
          ? 'rifle'
          : activeWeapon.id === 'weapon-machine-gun'
            ? 'machine-gun'
            : 'firearm'
      : undefined;
  const kind = firearmProp ?? ACTIVITY_PROP_BY_KIND[activity];
  if (!kind) {
    return null;
  }
  return {
    kind,
    textureKey: `actor-activity-prop:${kind}`,
    anchor: 'bottom-right',
    maxTileWidth: 0.5,
    maxTileHeight: 0.5,
    label: firearmProp && activeWeapon ? activeWeapon.label : PROP_LABELS[kind],
  };
}

export function getActorSleepMarker(actor: Actor): ActorSleepMarker | null {
  if (actor.activity?.kind !== 'sleeping') {
    return null;
  }
  return {
    kind: 'sleep-zzz',
    textureKey: 'actor-sleep-marker:sleep-zzz',
    anchor: 'above-head',
    label: 'Sleeping',
  };
}
