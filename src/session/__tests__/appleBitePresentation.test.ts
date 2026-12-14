import { describe, expect, it } from 'vitest';
import { AppleBitePresentation } from '../AppleBitePresentation.js';

const apple = { roomId: '0,0,0', spawnId: 1, typeId: 'normal', color: 0, position: { x: 5, y: 5 } };

describe('predicted apple feedback', () => {
  it('hides the selected apple, plays one bite for both lanes, and reveals a replacement apple', () => {
    const bites = new AppleBitePresentation();
    bites.useEpoch(1);
    expect(bites.predict(apple, apple.position, 4, 0)).toBe(true);
    expect(bites.hidden(apple, 3, 10, true)).toBe(true);
    expect(bites.confirm(1, 5)).toBe(false);
    expect(bites.confirm(1, 5)).toBe(false);
    expect(bites.claimOutcome(1)).toBe(true);
    expect(bites.claimOutcome(1)).toBe(false);
    expect(bites.hidden(apple, 4, 20, true)).toBe(true);
    expect(bites.hidden({ ...apple, spawnId: 2 }, 4, 20, true)).toBe(false);
  });

  it('tracks separate predicted apples without unrelated snapshots canceling feedback', () => {
    const bites = new AppleBitePresentation();
    const secondary = { ...apple, spawnId: 2, position: { x: 6, y: 5 } };
    expect(bites.predict(apple, apple.position, 4, 0)).toBe(true);
    expect(bites.hidden(secondary, 3, 10, true)).toBe(false);
    expect(bites.hidden(apple, 3, 10, true)).toBe(true);
    expect(bites.predict(secondary, secondary.position, 5, 20)).toBe(true);
    expect(bites.confirm(1, 4)).toBe(false);
    expect(bites.confirm(2, 5)).toBe(false);
    expect(bites.hidden(secondary, 5, 21, true)).toBe(true);
    expect(bites.hidden({ ...secondary, spawnId: 3 }, 5, 21, true)).toBe(false);
  });

  it('does not replay a bite if the sprite disappears before confirmation arrives', () => {
    const bites = new AppleBitePresentation();
    expect(bites.predict(apple, apple.position, 4, 0)).toBe(true);
    bites.pruneExpired(100);
    expect(bites.confirm(apple.spawnId, 5)).toBe(false);
  });

  it('restores on correction, timeout, hold or epoch change', () => {
    const bites = new AppleBitePresentation();
    bites.useEpoch(1);
    bites.predict(apple, apple.position, 4, 0);
    expect(bites.hidden(apple, 5, 10, true)).toBe(false);
    bites.predict(apple, apple.position, 6, 100);
    expect(bites.hidden(apple, 5, 501, true)).toBe(false);
    bites.predict(apple, apple.position, 7, 600);
    expect(bites.hidden(apple, 6, 601, false)).toBe(false);
    bites.confirm(1, 8);
    bites.useEpoch(2);
    expect(bites.hidden(apple, 0, 610, true)).toBe(false);
  });

  it('predicts a moving apple from its visible tile and reveals it when it moves', () => {
    const bites = new AppleBitePresentation();
    const moving = { ...apple, typeId: 'roadRash' };
    expect(bites.predict(moving, apple.position, 4, 0)).toBe(true);
    expect(bites.hidden(moving, 3, 10, true)).toBe(true);
    const moved = { ...moving, position: { x: 6, y: 5 } };
    expect(bites.hidden(moved, 3, 10, true)).toBe(false);
    expect(bites.predict(moved, moved.position, 5, 20)).toBe(true);
    expect(bites.confirm(moved.spawnId, 5)).toBe(false);
  });

  it('predicts an open shield approach and waits for authority on a guarded one', () => {
    const bites = new AppleBitePresentation();
    const right = { x: 1, y: 0 };
    const shielded = { ...apple, typeId: 'shielded', metadata: { protectedDirs: [right] } };
    expect(bites.predict(shielded, apple.position, 4, 0)).toBe(false);
    expect(bites.predict(shielded, apple.position, 4, 0, right)).toBe(false);
    expect(bites.predict(shielded, apple.position, 4, 0, { x: 0, y: 1 })).toBe(true);
  });
});
