import { describe, expect, it } from 'vitest';
import {
  commandForGamepadButton,
  focusIndexForDirection,
  keyboardEventToNavCommand,
  nextIndex,
} from '../navigationCommands.js';

describe('keyboardEventToNavCommand', () => {
  it('maps the shared menu keys to controller commands', () => {
    expect(keyboardEventToNavCommand({ key: 'ArrowUp' })).toBe('up');
    expect(keyboardEventToNavCommand({ key: 'ArrowDown' })).toBe('down');
    expect(keyboardEventToNavCommand({ key: 'ArrowLeft' })).toBe('left');
    expect(keyboardEventToNavCommand({ key: 'ArrowRight' })).toBe('right');
    expect(keyboardEventToNavCommand({ key: 'Enter' })).toBe('confirm');
    expect(keyboardEventToNavCommand({ key: ' ' })).toBe('confirm');
    expect(keyboardEventToNavCommand({ key: 'Escape' })).toBe('cancel');
    expect(keyboardEventToNavCommand({ key: 'PageUp' })).toBe('scrollUp');
    expect(keyboardEventToNavCommand({ key: 'PageDown' })).toBe('scrollDown');
  });

  it('maps Tab to one step and Shift+Tab back', () => {
    expect(keyboardEventToNavCommand({ key: 'Tab' })).toBe('down');
    expect(keyboardEventToNavCommand({ key: 'Tab', shiftKey: true })).toBe('up');
  });

  it('leaves text-entry and action keys unmapped', () => {
    expect(keyboardEventToNavCommand({ key: 'a' })).toBeNull();
    expect(keyboardEventToNavCommand({ key: 'q' })).toBeNull();
    expect(keyboardEventToNavCommand({ key: 'Home' })).toBeNull();
    expect(keyboardEventToNavCommand({ key: 'Backspace' })).toBeNull();
  });
});

describe('nextIndex', () => {
  it('wraps by default and skips disabled entries', () => {
    const isDisabled = (i: number) => i === 1;
    expect(nextIndex(0, 3, 1, { isDisabled })).toBe(2);
    expect(nextIndex(2, 3, 1)).toBe(0);
    expect(nextIndex(0, 3, -1)).toBe(2);
  });

  it('supports grid steps and clamping', () => {
    expect(nextIndex(0, 6, 3)).toBe(3);
    expect(nextIndex(4, 6, 3)).toBe(1);
    expect(nextIndex(0, 3, -1, { wrap: false })).toBe(0);
    expect(nextIndex(2, 3, 1, { wrap: false })).toBe(2);
  });

  it('is safe for empty lists', () => {
    expect(nextIndex(0, 0, 1)).toBe(0);
  });
});

describe('focusIndexForDirection', () => {
  it('starts from the first or last control when nothing is focused', () => {
    expect(focusIndexForDirection(-1, 4, 'forward')).toBe(0);
    expect(focusIndexForDirection(-1, 4, 'backward')).toBe(3);
  });

  it('wraps from a focused control', () => {
    expect(focusIndexForDirection(0, 4, 'backward')).toBe(3);
    expect(focusIndexForDirection(3, 4, 'forward')).toBe(0);
    expect(focusIndexForDirection(1, 4, 'forward')).toBe(2);
  });

  it('reports no control for an empty rail', () => {
    expect(focusIndexForDirection(-1, 0, 'forward')).toBe(-1);
  });
});

describe('commandForGamepadButton', () => {
  it('uses the standard map shared with ControllerInput', () => {
    expect(commandForGamepadButton(0)).toBe('confirm');
    expect(commandForGamepadButton(1)).toBe('cancel');
    expect(commandForGamepadButton(2)).toBe('primary');
    expect(commandForGamepadButton(4)).toBe('primaryTabPrevious');
    expect(commandForGamepadButton(5)).toBe('primaryTabNext');
    expect(commandForGamepadButton(6)).toBe('subTabPrevious');
    expect(commandForGamepadButton(7)).toBe('subTabNext');
    expect(commandForGamepadButton(8)).toBe('map');
    expect(commandForGamepadButton(9)).toBe('menu');
    expect(commandForGamepadButton(3)).toBeNull();
    expect(commandForGamepadButton(12)).toBeNull();
  });
});
