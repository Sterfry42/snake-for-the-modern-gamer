import type { Actor } from '../../actors/actorTypes.js';
import { ambientCampfire } from '../../npcs/encounterSocial.js';
import { actorVisualIdentity, type ActorVisualIdentity } from '../../actors/actorVisualIdentity.js';
import type { RuntimeSpriteRecipe } from '../runtimeSpriteFactory.js';
import { drawStructureProp } from './structurePropArt.js';

type FrontierPropKind = 'body' | 'grave' | 'campfire' | 'outpost';

export interface FrontierProp {
  id: string;
  kind: FrontierPropKind;
  x: number;
  y: number;
  identity?: ActorVisualIdentity;
  hasLoot?: boolean;
}

export function frontierProps(actors: readonly Actor[]): FrontierProp[] {
  const props: FrontierProp[] = [];
  for (const actor of actors) {
    if (actor.remains && actor.presence) {
      props.push({
        id: `remains:${actor.id}`,
        kind: actor.remains.kind,
        ...actor.presence.position,
        identity: actorVisualIdentity(actor),
        hasLoot:
          actor.remains.score > 0 ||
          Object.values(actor.remains.inventory).some((count) => count > 0),
      });
      continue;
    }
    if (actor.presence && actor.flags.frontierOutpost === actor.presence.roomId) {
      props.push({
        id: `outpost:${actor.id}`,
        kind: 'outpost',
        x: actor.presence.anchor?.x ?? actor.presence.position.x,
        y: actor.presence.anchor?.y ?? actor.presence.position.y,
      });
    }
    const ambientFire = actor.presence ? ambientCampfire(actor, actor.presence.roomId) : undefined;
    const fire = ambientFire ?? actor.flags.frontierCampfire;
    if (
      actor.presence &&
      fire &&
      typeof fire === 'object' &&
      'x' in fire &&
      'y' in fire &&
      typeof fire.x === 'number' &&
      typeof fire.y === 'number'
    ) {
      props.push({ id: `campfire:${actor.id}`, kind: 'campfire', x: fire.x, y: fire.y });
    }
  }
  return props;
}

export const frontierPropRecipe: RuntimeSpriteRecipe<FrontierPropKind, Record<string, never>> = {
  id: 'frontier-prop',
  variants: ['body', 'grave', 'campfire', 'outpost'],
  getPaletteKey: () => 'default',
  draw(context, variant, size) {
    const unit = Math.max(1, Math.floor(size / 8));
    const pixel = (x: number, y: number, width: number, height: number, color: string) => {
      context.fillStyle = color;
      context.fillRect(x * unit, y * unit, width * unit, height * unit);
    };
    if (variant === 'body') {
      pixel(1, 3, 6, 3, '#252827');
      pixel(1, 4, 2, 1, '#bba38a');
      pixel(3, 4, 3, 1, '#637b70');
    } else if (variant === 'grave') {
      pixel(1, 6, 6, 1, '#80664a');
      pixel(2, 2, 4, 4, '#535a5a');
      pixel(3, 1, 2, 5, '#9da7a2');
      pixel(3, 3, 2, 1, '#535a5a');
    } else if (variant === 'outpost') {
      pixel(1, 6, 6, 1, '#4b3127');
      pixel(1, 4, 6, 2, '#765345');
      pixel(2, 3, 4, 1, '#9c7361');
      pixel(3, 2, 2, 1, '#a33d39');
      pixel(3, 4, 2, 2, '#29252a');
    } else {
      drawStructureProp(context, 'campfire', size);
    }
  },
};
