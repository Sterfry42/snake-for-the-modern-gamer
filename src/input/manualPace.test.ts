import { describe, expect, it } from 'vitest';
import { ManualHold, StepBudget } from './manualPace.js';
describe('manual steps', () => {
  it('waits before repeating and discards missed frames and released input', () => {
    const hold = new ManualHold(),
      up = { x: 0, y: -1 };
    hold.press('KeyW', up, 0);
    expect(hold.poll(249)).toBeUndefined();
    expect(hold.poll(250)).toEqual(up);
    expect(hold.poll(374)).toBeUndefined();
    expect(hold.poll(375)).toEqual(up);
    expect(hold.poll(3000)).toEqual(up);
    expect(hold.poll(3000)).toBeUndefined();
    hold.release('KeyW');
    expect(hold.poll(4000)).toBeUndefined();
  });
  it('keeps an eight-step cadence across frame jitter without catch-up bursts', () => {
    const hold = new ManualHold();
    const left = { x: -1, y: 0 };
    hold.press('KeyA', left, 0);
    expect(hold.poll(267)).toEqual(left);
    expect(hold.poll(375)).toEqual(left);
    expect(hold.poll(380)).toBeUndefined();
    hold.release();
    expect(hold.poll(500)).toBeUndefined();
  });
  it('limits malicious repeat storms while allowing quick taps', () => {
    const b = new StepBudget();
    expect(Array.from({ length: 500 }, () => b.take(1)).filter(Boolean)).toHaveLength(3);
    expect(b.take(125)).toBe(false);
    expect(b.take(126)).toBe(true);
  });
});
