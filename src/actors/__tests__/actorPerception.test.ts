import { describe, expect, it } from 'vitest';
import {
  canDetectActorTarget,
  encounterSightRadius,
  trackActorTarget,
} from '../actorPerception.js';

describe('shared actor perception', () => {
  const room = {
    layout: ['........', '........', '...#....', '........', '........'],
  };
  const from = { x: 1, y: 2 };

  it('detects nearby targets but not through a wall or outside the sight radius', () => {
    expect(encounterSightRadius(36)).toBe(27);
    expect(canDetectActorTarget(room, from, { x: 2, y: 2 }, 6)).toBe(true);
    expect(canDetectActorTarget(room, from, { x: 5, y: 2 }, 6)).toBe(false);
    expect(canDetectActorTarget(room, from, { x: 1, y: 4 }, 1)).toBe(false);
  });

  it('remembers the last visible tile rather than tracking a hidden target', () => {
    const seen = trackActorTarget(room, from, { x: 1, y: 4 }, undefined, 6);
    expect(seen).toEqual({ visible: true, lastKnown: { x: 1, y: 4 } });
    const hidden = trackActorTarget(room, from, { x: 5, y: 2 }, seen.lastKnown, 6);
    expect(hidden).toEqual({ visible: false, lastKnown: { x: 1, y: 4 } });
    expect(trackActorTarget(room, { x: 1, y: 3 }, undefined, hidden.lastKnown, 6)).toEqual({
      visible: false,
      lastKnown: undefined,
    });
  });

  it('allows foliage to hide a distant target but not one beside an observer', () => {
    const covered = {
      ...room,
      vegetation: [
        {
          x: 5,
          y: 1,
          variant: 'tree-1' as const,
          ambientTree: true as const,
          canopySize: 3 as const,
        },
      ],
    };
    const target = { x: 4, y: 1 };
    expect(canDetectActorTarget(covered, { x: 1, y: 1 }, target, 6)).toBe(false);
    expect(canDetectActorTarget(covered, { x: 3, y: 1 }, target, 6)).toBe(true);
  });
});
