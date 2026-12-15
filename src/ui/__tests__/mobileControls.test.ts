import { describe, it, expect } from 'vitest';
import { getMobileActionButtons } from '../mobileControls.js';

/**
 * The touch deck's action diamond swaps M (maneuver — meaningless underground)
 * for Y (place) in Minecraft mode, so every core MC action the controller
 * carries has a touch binding. Pure routing, no DOM: the wise old snake taps
 * what it looks at, one button ahead.
 */
describe('mobile action buttons', () => {
  it('default diamond carries the maneuver button', () => {
    expect(getMobileActionButtons(false).map((button) => button.actionId)).toEqual([
      'ability.context',
      'maneuver.activate',
      'back.cancel',
      'interact.confirm',
    ]);
  });

  it('minecraft diamond swaps maneuver for place', () => {
    const buttons = getMobileActionButtons(true);
    expect(buttons.map((button) => button.actionId)).toEqual([
      'ability.context',
      'ability.primary',
      'back.cancel',
      'interact.confirm',
    ]);
    const yButton = buttons.find((button) => button.css === 'y');
    expect(yButton?.label).toBe('Y');
    expect(yButton?.ariaLabel).toBe('Place block');
  });

  it('keeps break, back, and interact on both diamonds', () => {
    for (const minecraftMode of [false, true]) {
      const actionIds = getMobileActionButtons(minecraftMode).map((button) => button.actionId);
      expect(actionIds).toContain('ability.context');
      expect(actionIds).toContain('back.cancel');
      expect(actionIds).toContain('interact.confirm');
    }
  });
});
