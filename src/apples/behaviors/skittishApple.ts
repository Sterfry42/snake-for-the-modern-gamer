/**
 * Skittish Apple
 */
import { shuffle, type Vector2Like } from '../../core/math.js';
import { AppleInstance, type AppleMoveContext, type AppleRewards } from '../types.js';
import { CARDINAL_DIRECTIONS } from '../../core/math.js';
import { roomTileToWorld } from '../../world/roomTileMovement.js';
import { resolveAppleMove } from '../appleMovement.js';

export class SkittishApple extends AppleInstance {
  constructor(
    roomId: string,
    position: Vector2Like,
    typeId: string,
    color: number,
    private readonly moveChance: number,
  ) {
    super(roomId, position, typeId, color);
  }

  override onConsume(): AppleRewards {
    return { growth: 2, bonusScore: 1 };
  }

  override shouldAttemptMove(context: AppleMoveContext): boolean {
    return context.rng() < this.moveChance;
  }

  override getMoveDirections(context: AppleMoveContext): Vector2Like[] {
    const head = context.snake[0];
    if (!head) {
      return shuffle(context.rng, CARDINAL_DIRECTIONS);
    }

    const evaluated = CARDINAL_DIRECTIONS.map((dir) => this.evaluateDirection(dir, context, head));
    const anyValid = evaluated.some((entry) => !entry.blocked);

    if (!anyValid) {
      return shuffle(context.rng, CARDINAL_DIRECTIONS);
    }

    return evaluated
      .sort((a, b) => {
        if (a.blocked !== b.blocked) {
          return a.blocked ? 1 : -1;
        }
        if (b.distance !== a.distance) {
          return b.distance - a.distance;
        }
        return context.rng() - 0.5;
      })
      .map((entry) => entry.dir);
  }

  private evaluateDirection(
    dir: Vector2Like,
    context: AppleMoveContext,
    head: Vector2Like,
  ): { dir: Vector2Like; distance: number; blocked: boolean } {
    const target = resolveAppleMove(context, this.roomId, this.position, dir);
    if (!target) return { dir, distance: 0, blocked: true };
    const global = roomTileToWorld(target.roomId, target.position, context.grid);
    return {
      dir,
      distance: Math.abs(head.x - global.x) + Math.abs(head.y - global.y),
      blocked: false,
    };
  }
}
