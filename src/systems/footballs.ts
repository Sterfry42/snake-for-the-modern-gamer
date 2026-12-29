import type { Vector2Like } from '../core/math.js';
import type { RoomSnapshot } from '../world/types.js';

/** A thrown football in flight, grounded, or returning toward the snake. */
export interface FootballInstance {
  id: string;
  roomId: string;
  position: Vector2Like;
  direction: Vector2Like;
  age: number;
  maxAge: number;
  state: 'flying' | 'grounded' | 'returning';
  target?: Vector2Like;
}

/** Side-effects of a football step, translated to flags by the host. */
export type FootballStepEvent =
  | { kind: 'catch'; position: Vector2Like }
  | { kind: 'fumble'; position: Vector2Like }
  | { kind: 'pass'; from: Vector2Like; to: Vector2Like };

export function isCatchableFootballTile(
  room: RoomSnapshot,
  position: Vector2Like,
  cols: number,
  rows: number,
): boolean {
  return (
    position.x >= 0 &&
    position.x < cols &&
    position.y >= 0 &&
    position.y < rows &&
    room.layout[position.y]?.[position.x] !== '#'
  );
}

export function findGridironReceiverAt(
  room: RoomSnapshot,
  position: Vector2Like,
): Vector2Like | null {
  const actors = room.gridironYard ? [room.gridironYard.coach, ...room.gridironYard.players] : [];
  return actors.find((actor) => actor.x === position.x && actor.y === position.y) ?? null;
}

/** Unit step from `from` toward `to`, preferring the larger axis. */
export function resolveStepDirection(from: Vector2Like, to: Vector2Like): Vector2Like {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
}

/**
 * Advance every football in a room by one tick. Pure: callers translate
 * events (catch/fumble/pass) into flags and score, and store `next`.
 * Movement preserves the historical order: catch-at-position, age expiry,
 * grounded, wall fumble, catch, receiver return.
 */
export function stepFootballs(
  footballs: readonly FootballInstance[],
  room: RoomSnapshot,
  head: Vector2Like,
  cols: number,
  rows: number,
): { next: FootballInstance[]; events: FootballStepEvent[]; changed: boolean } {
  const next: FootballInstance[] = [];
  let changed = false;
  const events: FootballStepEvent[] = [];
  for (const football of footballs) {
    if (football.position.x === head.x && football.position.y === head.y) {
      events.push({ kind: 'catch', position: { ...head } });
      continue;
    }
    const aged = { ...football, age: football.age + 1 };
    if (aged.age > aged.maxAge) continue;
    if (aged.state === 'grounded') {
      next.push(aged);
      continue;
    }
    const nextPosition = {
      x: aged.position.x + aged.direction.x,
      y: aged.position.y + aged.direction.y,
    };
    if (!isCatchableFootballTile(room, nextPosition, cols, rows)) {
      events.push({ kind: 'fumble', position: { ...aged.position } });
      next.push({ ...aged, state: 'grounded', age: 0, maxAge: 3 });
      continue;
    }
    if (nextPosition.x === head.x && nextPosition.y === head.y) {
      events.push({ kind: 'catch', position: { ...head } });
      continue;
    }
    if (aged.state !== 'returning' && findGridironReceiverAt(room, nextPosition)) {
      next.push({
        ...aged,
        position: nextPosition,
        direction: resolveStepDirection(nextPosition, head),
        state: 'returning',
        target: head,
        age: 0,
        maxAge: 9,
      });
      events.push({ kind: 'pass', from: { ...nextPosition }, to: { ...head } });
      continue;
    }
    next.push({ ...aged, position: nextPosition });
    changed = true;
  }
  return { next, events, changed };
}
