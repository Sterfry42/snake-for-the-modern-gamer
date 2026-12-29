import type { Vector2Like } from '../core/math.js';
import { loadPlayerSettings } from '../config/playerSettings.js';
import type { ControlActionId } from '../input/controlActions.js';

export interface MobileControls {
  setDeckOpacity(opacity: number): void;
  setAccessory(action: import('../inventory/item.js').EquipmentModifiers['accessoryAction']): void;
  destroy(): void;
}

export interface MobileControlsOptions {
  onDirection: (x: number, y: number) => void;
  /**
   * Fired when a held D-pad finger lifts (and shortly after a swipe settles).
   * Snake movement is edge-triggered, so only held-input contexts (driving,
   * fishing) need it; the callback should be a no-op there.
   */
  onDirectionRelease?: (x: number, y: number) => void;
  onTogglePause: () => void;
  onAction?: (actionId: ControlActionId) => void;
}

/** How long a swipe keeps a held-input context (driving) engaged after the
 * finger lifts, so a swipe is a nudge rather than a zero-frame tap. */
export const SWIPE_HOLD_MS = 350;

export type SwipeDirection = { x: 0; y: -1 } | { x: 0; y: 1 } | { x: -1; y: 0 } | { x: 1; y: 0 };

export function resolveSwipeDirection(
  start: Vector2Like,
  end: Vector2Like,
  thresholdPx = 32,
): SwipeDirection | null {
  const dx = end.x - start.x;
  const dy = end.y - start.y;

  if (Math.hypot(dx, dy) < thresholdPx) {
    return null;
  }

  if (Math.abs(dx) >= Math.abs(dy)) {
    return { x: dx > 0 ? 1 : -1, y: 0 };
  }

  return { x: 0, y: dy > 0 ? 1 : -1 };
}

const vibrate = () => {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }

  navigator.vibrate(18);
};

function bindPress(
  button: HTMLButtonElement,
  handler: (event: PointerEvent) => void,
  cleanupCallbacks: Array<() => void>,
): void {
  const cancelContextMenu = (event: Event) => event.preventDefault();

  button.addEventListener('pointerdown', handler);
  button.addEventListener('contextmenu', cancelContextMenu);

  cleanupCallbacks.push(() => {
    button.removeEventListener('pointerdown', handler);
    button.removeEventListener('contextmenu', cancelContextMenu);
  });
}

function createButton(options: {
  className: string;
  label: string;
  ariaLabel: string;
  onPress: (event: PointerEvent) => void;
  /** When set, the button is held: release/cancel fires after the press. */
  onRelease?: (event: PointerEvent) => void;
  cleanupCallbacks: Array<() => void>;
}): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = options.className;
  button.textContent = options.label;
  button.setAttribute('aria-label', options.ariaLabel);
  if (options.onRelease) {
    bindHeldPress(button, options.onPress, options.onRelease, options.cleanupCallbacks);
  } else {
    bindPress(button, options.onPress, options.cleanupCallbacks);
  }
  return button;
}

/**
 * Press + release binding for held inputs: the D-pad must release its axis
 * when the finger lifts, the way a keyboard key releases, or driving would
 * stick at full throttle forever. Capture keeps the release on the button
 * even if the finger drifts off its quadrant.
 */
function bindHeldPress(
  button: HTMLButtonElement,
  onPress: (event: PointerEvent) => void,
  onRelease: (event: PointerEvent) => void,
  cleanupCallbacks: Array<() => void>,
): void {
  const cancelContextMenu = (event: Event) => event.preventDefault();
  let heldPointerId: number | null = null;
  const handlePress = (event: PointerEvent) => {
    heldPointerId = event.pointerId;
    button.setPointerCapture?.(event.pointerId);
    onPress(event);
  };
  const handleRelease = (event: PointerEvent) => {
    if (heldPointerId !== null && event.pointerId !== heldPointerId) return;
    heldPointerId = null;
    onRelease(event);
  };
  button.addEventListener('pointerdown', handlePress);
  button.addEventListener('pointerup', handleRelease);
  button.addEventListener('pointercancel', handleRelease);
  button.addEventListener('contextmenu', cancelContextMenu);
  cleanupCallbacks.push(() => {
    button.removeEventListener('pointerdown', handlePress);
    button.removeEventListener('pointerup', handleRelease);
    button.removeEventListener('pointercancel', handleRelease);
    button.removeEventListener('contextmenu', cancelContextMenu);
  });
}

/**
 * Shared press handler: cancel the browser gesture, give haptic feedback,
 * then hand the press to the scene.
 */
function createPressHandler(invoke: () => void): (event: PointerEvent) => void {
  return (event: PointerEvent) => {
    event.preventDefault();
    vibrate();
    invoke();
  };
}

function fireAction(options: MobileControlsOptions, actionId: ControlActionId): void {
  if (actionId === 'menu.pause') {
    // The Start button owns the pause toggle exclusively. Routing it through
    // onTogglePause (and not onAction as well) keeps the scene from
    // receiving the toggle twice per press.
    options.onTogglePause();
    return;
  }
  options.onAction?.(actionId);
}

export interface MobileActionButtonSpec {
  actionId: ControlActionId;
  label: string;
  ariaLabel: string;
  css: string;
}

/**
 * The action-button diamond for the deck. Minecraft mode swaps M (maneuver —
 * meaningless underground) for Y (place), so every core MC action the
 * controller carries has a touch binding: X breaks, Y places, A uses the
 * facing block or eats, B backs out. Pure and DOM-free so the routing stays
 * unit-testable. The wise old snake taps what it looks at, one button ahead.
 */
export function getMobileActionButtons(minecraftMode: boolean): readonly MobileActionButtonSpec[] {
  if (minecraftMode) {
    return [
      { actionId: 'ability.context', label: 'X', ariaLabel: 'Break block', css: 'x' },
      { actionId: 'ability.primary', label: 'Y', ariaLabel: 'Place block', css: 'y' },
      { actionId: 'back.cancel', label: 'B', ariaLabel: 'Back or cancel', css: 'b' },
      { actionId: 'interact.confirm', label: 'A', ariaLabel: 'Use block or eat', css: 'a' },
    ];
  }
  return [
    { actionId: 'ability.context', label: 'X', ariaLabel: 'Use context ability', css: 'x' },
    { actionId: 'maneuver.activate', label: 'M', ariaLabel: 'Use maneuver', css: 'maneuver' },
    { actionId: 'back.cancel', label: 'B', ariaLabel: 'Back or cancel', css: 'b' },
    { actionId: 'interact.confirm', label: 'A', ariaLabel: 'Interact or confirm', css: 'a' },
  ];
}

export function createMobileControls(
  options: MobileControlsOptions,
  minecraftMode = false,
): MobileControls {
  const cleanupCallbacks: Array<() => void> = [];
  const container = document.createElement('div');
  container.className = 'mobile-controls mobile-controls--handheld';

  const shell = document.createElement('div');
  shell.className = 'mobile-controls__shell';
  shell.setAttribute('aria-label', 'Mobile controls');

  const swipeLayer = document.createElement('div');
  swipeLayer.className = 'mobile-controls__swipe-layer';
  swipeLayer.setAttribute('aria-hidden', 'true');

  let swipeStart: Vector2Like | null = null;
  let swipePointerId: number | null = null;

  const handleSwipeStart = (event: PointerEvent) => {
    event.preventDefault();
    swipePointerId = event.pointerId;
    swipeStart = { x: event.clientX, y: event.clientY };
    swipeLayer.setPointerCapture?.(event.pointerId);
  };
  let swipeHoldTimer: ReturnType<typeof setTimeout> | null = null;
  const handleSwipeEnd = (event: PointerEvent) => {
    event.preventDefault();
    if (!swipeStart || swipePointerId !== event.pointerId) return;
    const direction = resolveSwipeDirection(swipeStart, { x: event.clientX, y: event.clientY });
    swipeStart = null;
    swipePointerId = null;
    if (!direction) return;
    vibrate();
    options.onDirection(direction.x, direction.y);
    if (options.onDirectionRelease) {
      if (swipeHoldTimer !== null) clearTimeout(swipeHoldTimer);
      swipeHoldTimer = setTimeout(() => {
        swipeHoldTimer = null;
        options.onDirectionRelease?.(direction.x, direction.y);
      }, SWIPE_HOLD_MS);
    }
  };
  const handleSwipeCancel = (event: PointerEvent) => {
    event.preventDefault();
    swipeStart = null;
    swipePointerId = null;
  };

  swipeLayer.addEventListener('pointerdown', handleSwipeStart);
  swipeLayer.addEventListener('pointerup', handleSwipeEnd);
  swipeLayer.addEventListener('pointercancel', handleSwipeCancel);
  cleanupCallbacks.push(() => {
    if (swipeHoldTimer !== null) clearTimeout(swipeHoldTimer);
    swipeLayer.removeEventListener('pointerdown', handleSwipeStart);
    swipeLayer.removeEventListener('pointerup', handleSwipeEnd);
    swipeLayer.removeEventListener('pointercancel', handleSwipeCancel);
  });

  const dpadPanel = document.createElement('section');
  dpadPanel.className = 'mobile-controls__dpad-panel';
  dpadPanel.setAttribute('aria-label', 'Movement controls');
  const dpad = document.createElement('div');
  dpad.className = 'mobile-controls__dpad-cross';

  const directions = [
    { label: '▲', ariaLabel: 'Move up', x: 0, y: -1, className: 'up' },
    { label: '◀', ariaLabel: 'Move left', x: -1, y: 0, className: 'left' },
    { label: '▶', ariaLabel: 'Move right', x: 1, y: 0, className: 'right' },
    { label: '▼', ariaLabel: 'Move down', x: 0, y: 1, className: 'down' },
  ] as const;

  for (const direction of directions) {
    dpad.appendChild(
      createButton({
        className: `mobile-controls__dpad-button mobile-controls__dpad-button--${direction.className}`,
        label: direction.label,
        ariaLabel: direction.ariaLabel,
        onPress: createPressHandler(() => options.onDirection(direction.x, direction.y)),
        // Held: lift releases the axis (driving, fishing). Snake turns are
        // edge-triggered, so this is a no-op for ordinary movement. Release
        // needs no haptic tick, just the callback.
        onRelease: options.onDirectionRelease
          ? (event: PointerEvent) => {
              event.preventDefault();
              options.onDirectionRelease?.(direction.x, direction.y);
            }
          : undefined,
        cleanupCallbacks,
      }),
    );
  }
  const dpadCenter = document.createElement('div');
  dpadCenter.className = 'mobile-controls__dpad-center';
  dpadCenter.setAttribute('aria-hidden', 'true');
  dpad.appendChild(dpadCenter);
  dpadPanel.appendChild(dpad);

  const centerPanel = document.createElement('section');
  centerPanel.className = 'mobile-controls__center-panel';
  centerPanel.setAttribute('aria-label', 'System controls');

  centerPanel.appendChild(
    createButton({
      className: 'mobile-controls__utility-button mobile-controls__utility-button--select',
      label: 'Select',
      ariaLabel: 'Toggle map',
      onPress: createPressHandler(() => fireAction(options, 'map.toggle')),
      cleanupCallbacks,
    }),
  );
  centerPanel.appendChild(
    createButton({
      className: 'mobile-controls__utility-button mobile-controls__utility-button--start',
      label: 'Start',
      ariaLabel: 'Toggle menu',
      onPress: createPressHandler(() => fireAction(options, 'menu.pause')),
      cleanupCallbacks,
    }),
  );

  centerPanel.appendChild(
    createButton({
      className: 'mobile-controls__utility-button mobile-controls__utility-button--save',
      label: 'Save',
      ariaLabel: 'Quick save',
      onPress: createPressHandler(() => fireAction(options, 'save.quick')),
      cleanupCallbacks,
    }),
  );

  const accessoryButton = createButton({
    className: 'mobile-controls__utility-button mobile-controls__utility-button--accessory',
    label: 'Accessory',
    ariaLabel: 'Activate equipped accessory',
    onPress: createPressHandler(() => fireAction(options, 'accessory.activate')),
    cleanupCallbacks,
  });
  accessoryButton.hidden = true;
  centerPanel.appendChild(accessoryButton);

  const actionPanel = document.createElement('section');
  actionPanel.className = 'mobile-controls__action-panel';
  actionPanel.setAttribute('aria-label', 'Action controls');

  const actionButtons = getMobileActionButtons(minecraftMode);

  for (const actionButton of actionButtons) {
    actionPanel.appendChild(
      createButton({
        className: `mobile-controls__action-button mobile-controls__action-button--${actionButton.css}`,
        label: actionButton.label,
        ariaLabel: actionButton.ariaLabel,
        onPress: createPressHandler(() => fireAction(options, actionButton.actionId)),
        cleanupCallbacks,
      }),
    );
  }

  shell.appendChild(swipeLayer);
  shell.appendChild(dpadPanel);
  shell.appendChild(centerPanel);
  shell.appendChild(actionPanel);
  container.style.opacity = String(loadPlayerSettings().touchDeckOpacity);
  container.appendChild(shell);
  document.body.appendChild(container);

  return {
    setDeckOpacity: (opacity: number) => {
      container.style.opacity = String(opacity);
    },
    setAccessory: (action) => {
      const hidden = !action || minecraftMode;
      if (accessoryButton.hidden !== hidden) accessoryButton.hidden = hidden;
      const label = action === 'snakephone' ? 'Phone' : action === 'gopro' ? 'GoPro' : 'Survey';
      if (accessoryButton.textContent !== label) {
        accessoryButton.textContent = label;
        accessoryButton.setAttribute('aria-label', `Activate ${label}`);
      }
    },
    destroy: () => {
      for (const cleanup of cleanupCallbacks) cleanup();
      container.remove();
    },
  };
}
