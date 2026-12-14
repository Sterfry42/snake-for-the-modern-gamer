import type { ActorFirearmWindup, ActorWeaponEntry } from './actorTypes.js';
import type { Vector2Like } from '../core/math.js';
import { getAdvancedFirearm } from '../systems/firearmCatalog.js';
import { normalizedAim } from '../systems/projectileGeometry.js';

/** Commit the aim once; changing targets cannot rotate a shot already in progress. */
export function beginActorFirearmWindup(
  roomId: string,
  weapon: ActorWeaponEntry,
  direction: Vector2Like,
  targetActorId?: string,
): ActorFirearmWindup | undefined {
  const definition = getAdvancedFirearm(weapon.id);
  const aim = normalizedAim(direction);
  if (!definition || !aim || definition.blastRadius || definition.lob) return undefined;
  const duration = definition.aim === 'free' ? 6 : 4;
  return {
    roomId,
    weapon: { ...weapon },
    direction: aim,
    ticks: duration,
    duration,
    targetActorId,
  };
}

export function advanceActorFirearmWindup(
  action: ActorFirearmWindup,
  roomId: string,
):
  | { kind: 'cancel' }
  | { kind: 'wait'; action: ActorFirearmWindup }
  | { kind: 'fire'; action: ActorFirearmWindup } {
  if (action.roomId !== roomId) return { kind: 'cancel' };
  if (action.ticks > 1) return { kind: 'wait', action: { ...action, ticks: action.ticks - 1 } };
  return { kind: 'fire', action };
}
