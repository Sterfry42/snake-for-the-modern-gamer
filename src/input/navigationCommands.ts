import type { ControllerNavCommand } from './controllerNavigation.js';

/**
 * Unified menu navigation primitives shared by keyboard, controller, and DOM
 * panels. One keyboard mapping and one list-stepping rule live here so each
 * overlay can no longer invent its own (slightly different) version.
 *
 * Keyboard -> command (controller command vocabulary):
 *   ArrowUp/Down/Left/Right -> up/down/left/right
 *   Tab / Shift+Tab           -> down / up (Tab is one-step list movement,
 *                                not browser focus, inside modal menus)
 *   Enter / Space             -> confirm
 *   Escape                    -> cancel
 *   PageUp / PageDown         -> scrollUp / scrollDown
 * `primary`, `menu`, `map`, the tab shoulders/triggers and right-stick
 * scrolling have no keyboard equivalent here; overlays that expose them on
 * keyboard pick their own keys (e.g. the pause menu uses Tab for tabs) and
 * route them through handleControllerCommand instead.
 */
export interface KeyboardEventLike {
  key: string;
  shiftKey?: boolean;
}

export function keyboardEventToNavCommand(event: KeyboardEventLike): ControllerNavCommand | null {
  switch (event.key) {
    case 'ArrowUp':
      return 'up';
    case 'ArrowDown':
      return 'down';
    case 'ArrowLeft':
      return 'left';
    case 'ArrowRight':
      return 'right';
    case 'Tab':
      return event.shiftKey ? 'up' : 'down';
    case 'Enter':
    case ' ':
      return 'confirm';
    case 'Escape':
      return 'cancel';
    case 'PageUp':
      return 'scrollUp';
    case 'PageDown':
      return 'scrollDown';
    default:
      return null;
  }
}

export interface NextIndexOptions {
  /** Wrap at the ends instead of stopping. Default: true. */
  wrap?: boolean;
  /** Return the index of the disabled entries to skip. */
  isDisabled?: (index: number) => boolean;
  /** Grid row length for up/down steps. Default: 1. */
  columns?: number;
}

/**
 * Move from `current` by `delta` positions in a list, skipping disabled
 * entries. Used for the focusable-list steppers (popups, card table, title
 * rows) where movement is one dimension and the delta carries the step.
 */
export function nextIndex(
  current: number,
  count: number,
  delta: number,
  options: NextIndexOptions = {},
): number {
  if (count <= 0) return 0;
  const wrap = options.wrap ?? true;
  const isDisabled = options.isDisabled ?? (() => false);
  const clamped = Math.min(Math.max(0, current), count - 1);
  const step = Math.max(1, Math.abs(delta));
  for (let attempts = 0; attempts < count; attempts += 1) {
    const raw = clamped + Math.sign(delta) * step * (attempts + 1);
    const index = wrap ? ((raw % count) + count) % count : Math.min(Math.max(0, raw), count - 1);
    if (!isDisabled(index)) return index;
    if ((!wrap && index === 0) || (!wrap && index === count - 1)) break;
  }
  return clamped;
}

/**
 * Focus index for DOM button rails (church, bank, settlement, phone-style
 * button lists) when the current focus is `current` (-1 when the dialog
 * itself holds focus, never an element). Unlike naive modulo from -1,
 * a first forward press lands on the first control and a backward press
 * on the last.
 */
export function focusForDirection(command: ControllerNavCommand): 'forward' | 'backward' | null {
  return command === 'down' || command === 'right'
    ? 'forward'
    : command === 'up' || command === 'left'
      ? 'backward'
      : null;
}

export function focusIndexForDirection(
  current: number,
  count: number,
  direction: 'forward' | 'backward',
): number {
  if (count <= 0) return -1;
  if (current < 0) return direction === 'forward' ? 0 : count - 1;
  return (((current + (direction === 'forward' ? 1 : -1)) % count) + count) % count;
}

/** Default standard-gamepad button map, shared by `ControllerInput`. */
export const DEFAULT_GAMEPAD_BUTTONS = {
  confirm: 0,
  cancel: 1,
  primary: 2,
  primaryTabPrevious: 4,
  primaryTabNext: 5,
  subTabPrevious: 6,
  subTabNext: 7,
  map: 8,
  menu: 9,
} as const;

export function commandForGamepadButton(
  index: number,
  buttons: Readonly<typeof DEFAULT_GAMEPAD_BUTTONS> = DEFAULT_GAMEPAD_BUTTONS,
): ControllerNavCommand | null {
  if (index === buttons.confirm) return 'confirm';
  if (index === buttons.cancel) return 'cancel';
  if (index === buttons.primary) return 'primary';
  if (index === buttons.primaryTabPrevious) return 'primaryTabPrevious';
  if (index === buttons.primaryTabNext) return 'primaryTabNext';
  if (index === buttons.subTabPrevious) return 'subTabPrevious';
  if (index === buttons.subTabNext) return 'subTabNext';
  if (index === buttons.menu) return 'menu';
  if (index === buttons.map) return 'map';
  return null;
}
