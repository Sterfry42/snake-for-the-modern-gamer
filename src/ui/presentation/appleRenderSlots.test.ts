import { describe, expect, it } from 'vitest';
import { applePresentationId, appleRenderSlots } from './appleRenderSlots.js';
import type { AppleSnapshot } from '../../apples/types.js';

describe('apple render slots', () => {
  const primary: AppleSnapshot = {
    roomId: 'cave:0,0,0:0',
    position: { x: 2, y: 3 },
    typeId: 'skittish',
    color: 0xff0000,
  };

  it('retains all twelve cave apples and enriches only the primary tile', () => {
    const apples = Array.from({ length: 12 }, (_, x) => ({ x: x + 2, y: 3 }));
    const slots = appleRenderSlots({ apple: apples[0], apples }, primary);
    expect(slots.map((slot) => slot.position)).toEqual(apples);
    expect(slots.filter((slot) => slot.snapshot)).toEqual([
      { position: primary.position, snapshot: primary },
    ]);
  });

  it('replaces a stale primary position instead of duplicating it', () => {
    const old = { x: 1, y: 3 };
    const other = { x: 5, y: 3 };
    expect(appleRenderSlots({ apple: old, apples: [old, other] }, primary)).toEqual([
      { position: primary.position, snapshot: primary },
      { position: other },
    ]);
  });

  it('renders the room collection even without a primary snapshot', () => {
    const apples = [
      { x: 1, y: 1 },
      { x: 2, y: 2 },
    ];
    expect(appleRenderSlots({ apples })).toEqual(apples.map((position) => ({ position })));
  });
});

it('preserves every typed snapshot and distinct identities for same-type apples', () => {
  const first: AppleSnapshot = {
    roomId: 'cave:0,0,0:0',
    position: { x: 2, y: 3 },
    typeId: 'skittish',
    color: 0x00ff00,
    spawnId: 1,
  };
  const second = { ...first, position: { x: 4, y: 3 }, color: 0x0000ff, spawnId: 2 };
  expect(appleRenderSlots({}, first, [first, second])).toEqual([
    { position: first.position, snapshot: first },
    { position: second.position, snapshot: second },
  ]);
  expect(applePresentationId(first)).not.toBe(applePresentationId(second));
  expect(applePresentationId(first)).toBe(
    applePresentationId({ ...first, position: second.position }),
  );
  expect(appleRenderSlots({ apple: first.position }, first, [])).toEqual([]);
});
