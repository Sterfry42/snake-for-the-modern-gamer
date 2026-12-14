import {
  CARDINAL_DIRECTIONS,
  manhattanDistance,
  vectorKey,
  type Vector2Like,
} from '../core/math.js';

interface ActorPathRequest {
  start: Vector2Like;
  goals: readonly Vector2Like[];
  canStandAt(position: Vector2Like): boolean;
  maxNodes?: number;
}

interface ActorPathResult {
  path: Vector2Like[];
  directions: Vector2Like[];
}

export function findActorGridPath(request: ActorPathRequest): ActorPathResult | null {
  if (!request.goals.length) return null;
  const goalKeys = new Set(request.goals.map((goal) => vectorKey(goal)));
  if (goalKeys.has(vectorKey(request.start))) {
    return { path: [{ ...request.start }], directions: [{ x: 0, y: 0 }] };
  }

  const maxNodes = request.maxNodes ?? 512;
  const queue: Vector2Like[] = [{ ...request.start }];
  const cameFrom = new Map<string, string | null>([[vectorKey(request.start), null]]);
  const positions = new Map<string, Vector2Like>([
    [vectorKey(request.start), { ...request.start }],
  ]);
  // Passability is stable within a search. Check walls once even when
  // multiple paths reach them, and only rank newly discovered neighbors.
  const blocked = new Set<string>();
  for (let index = 0; index < queue.length && index < maxNodes; index++) {
    const current = queue[index]!;
    const currentKey = vectorKey(current);
    const neighbors: Vector2Like[] = [];
    for (const direction of CARDINAL_DIRECTIONS) {
      const next = { x: current.x + direction.x, y: current.y + direction.y };
      const key = vectorKey(next);
      if (cameFrom.has(key) || blocked.has(key)) continue;
      if (!request.canStandAt(next)) {
        blocked.add(key);
        continue;
      }
      neighbors.push(next);
    }
    neighbors.sort(
      (a, b) => nearestGoalDistance(a, request.goals) - nearestGoalDistance(b, request.goals),
    );
    for (const next of neighbors) {
      const key = vectorKey(next);
      cameFrom.set(key, currentKey);
      positions.set(key, next);
      if (goalKeys.has(key)) {
        return buildPath(key, cameFrom, positions);
      }
      queue.push(next);
    }
  }

  return null;
}

function buildPath(
  goalKey: string,
  cameFrom: ReadonlyMap<string, string | null>,
  positions: ReadonlyMap<string, Vector2Like>,
): ActorPathResult {
  const reversed: Vector2Like[] = [];
  let cursor: string | null = goalKey;
  while (cursor) {
    const position = positions.get(cursor);
    if (position) {
      reversed.push(position);
    }
    cursor = cameFrom.get(cursor) ?? null;
  }
  const path = reversed.reverse();
  const directions = path.slice(1).map((position, index) => ({
    x: position.x - path[index]!.x,
    y: position.y - path[index]!.y,
  }));
  return { path, directions };
}

function nearestGoalDistance(position: Vector2Like, goals: readonly Vector2Like[]): number {
  let best = Infinity;
  for (const goal of goals) best = Math.min(best, manhattanDistance(position, goal));
  return best;
}
