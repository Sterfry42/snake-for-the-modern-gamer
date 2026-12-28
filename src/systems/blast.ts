import { isWithinEuclideanRadius, type Vector2Like } from '../core/math.js';

/**
 * A general radial blast, independent of how it was armed.
 *
 * Bombs are the first producer (a `BombInstance` carries fuse/id state and
 * is converted with {@link blastFromBomb}); car impacts already detonate
 * through the same path. New radial effects (missiles, mines, spell AOEs)
 * should build a `RadialBlastRequest` instead of minting a `BombInstance`
 * or copying the detonation flow.
 */
export interface RadialBlastRequest {
  roomId: string;
  position: Vector2Like;
  radius: number;
  damage: number;
  enemiesOnly?: boolean;
  ignitedBySpell?: boolean;
  ownerPlayerId?: string;
  attribution?: 'player' | 'world';
  sourceActorId?: string;
  /** What armed the blast. Presentation/event naming still reports 'bomb'. */
  source: 'bomb' | 'car';
}

/** The subset of `BombInstance` a blast needs; kept structural so snakeGame's bomb type can convert without importing it here. */
export interface BlastSource {
  roomId: string;
  position: Vector2Like;
  radius: number;
  damage: number;
  enemiesOnly?: boolean;
  ignitedBySpell?: boolean;
  ownerPlayerId?: string;
  attribution?: 'player' | 'world';
  sourceActorId?: string;
}

export function blastFromBomb(
  source: BlastSource,
  sourceKind: 'bomb' | 'car' = 'bomb',
): RadialBlastRequest {
  return {
    roomId: source.roomId,
    position: { ...source.position },
    radius: source.radius,
    damage: source.damage,
    enemiesOnly: source.enemiesOnly,
    ignitedBySpell: source.ignitedBySpell,
    ownerPlayerId: source.ownerPlayerId,
    attribution: source.attribution,
    sourceActorId: source.sourceActorId,
    source: sourceKind,
  };
}

export function isWithinBlastRadius(position: Vector2Like, blast: RadialBlastRequest): boolean {
  return isWithinEuclideanRadius(position, blast.position, blast.radius);
}

/** Every cell of `layout` inside the blast radius, in row-major order. */
export function blastCellsInRoom(
  layout: readonly string[],
  blast: RadialBlastRequest,
): Vector2Like[] {
  return layout.flatMap((row, y) =>
    [...row].flatMap((_, x) => (isWithinBlastRadius({ x, y }, blast) ? [{ x, y }] : [])),
  );
}
