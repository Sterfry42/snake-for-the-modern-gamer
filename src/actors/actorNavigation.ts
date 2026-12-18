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
  // A* with integer Manhattan priorities. Prefer the deepest node within a priority to avoid
  // flooding an open rectangle of equally short routes; a better route can reopen a node.
  const startKey = vectorKey(request.start);
  const frontier = new Map<number, Array<{ position: Vector2Like; cost: number }>>();
  let priority = nearestGoalDistance(request.start, request.goals);
  frontier.set(priority, [{ position: { ...request.start }, cost: 0 }]);
  const costs = new Map<string, number>([[startKey, 0]]);
  const cameFrom = new Map<string, string | null>([[startKey, null]]);
  const positions = new Map<string, Vector2Like>([[startKey, { ...request.start }]]);
  const passable = new Map<string, boolean>([[startKey, true]]);
  let expanded = 0;
  while (frontier.size && expanded < maxNodes) {
    const bucket = frontier.get(priority);
    if (!bucket?.length) {
      frontier.delete(priority);
      if (!frontier.size) break;
      priority = Math.min(...frontier.keys());
      continue;
    }
    const { position: current, cost } = bucket.pop()!;
    const currentKey = vectorKey(current);
    if (costs.get(currentKey) !== cost) continue;
    if (goalKeys.has(currentKey)) return buildPath(currentKey, cameFrom, positions);
    expanded++;
    for (const direction of CARDINAL_DIRECTIONS) {
      const next = { x: current.x + direction.x, y: current.y + direction.y };
      const key = vectorKey(next);
      const nextCost = cost + 1;
      if ((costs.get(key) ?? Infinity) <= nextCost) continue;
      let open = passable.get(key);
      if (open === undefined) {
        open = request.canStandAt(next);
        passable.set(key, open);
      }
      if (!open) continue;
      costs.set(key, nextCost);
      cameFrom.set(key, currentKey);
      positions.set(key, next);
      const score = nextCost + nearestGoalDistance(next, request.goals);
      const entries = frontier.get(score) ?? [];
      entries.push({ position: next, cost: nextCost });
      frontier.set(score, entries);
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
