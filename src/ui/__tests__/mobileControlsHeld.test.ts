import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearPlayerSettingsCache } from '../../config/playerSettings.js';
import { createMobileControls, SWIPE_HOLD_MS } from '../mobileControls.js';

type Listener = (event: never) => void;

class FakeElement {
  className = '';
  textContent = '';
  hidden = false;
  style: Record<string, string> = {};
  parent: FakeElement | null = null;
  children: FakeElement[] = [];
  attributes = new Map<string, string>();
  listeners = new Map<string, Set<Listener>>();
  capturedPointerId: number | null = null;

  appendChild(child: FakeElement): void {
    child.parent = this;
    this.children.push(child);
  }

  remove(): void {
    if (this.parent) {
      this.parent.children = this.parent.children.filter((child) => child !== this);
      this.parent = null;
    }
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  setPointerCapture(pointerId: number): void {
    this.capturedPointerId = pointerId;
  }

  addEventListener(type: string, listener: Listener): void {
    const listeners = this.listeners.get(type) ?? new Set();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: Listener): void {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type: string, event: Record<string, unknown>): void {
    for (const listener of [...(this.listeners.get(type) ?? [])]) {
      (listener as (e: never) => void)(event as never);
    }
  }

  findAll(predicate: (element: FakeElement) => boolean): FakeElement[] {
    const found: FakeElement[] = [];
    const visit = (element: FakeElement): void => {
      if (predicate(element)) found.push(element);
      for (const child of element.children) visit(child);
    };
    visit(this);
    return found;
  }
}

function installDom(): { body: FakeElement; restore: () => void } {
  const previousDocument = (globalThis as { document?: unknown }).document;
  const previousNavigator = (globalThis as { navigator?: unknown }).navigator;
  const body = new FakeElement();
  const documentStub = {
    body,
    createElement: () => new FakeElement(),
  };
  Object.defineProperty(globalThis, 'document', { value: documentStub, configurable: true });
  Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
  clearPlayerSettingsCache();
  return {
    body,
    restore: () => {
      Object.defineProperty(globalThis, 'document', {
        value: previousDocument,
        configurable: true,
      });
      Object.defineProperty(globalThis, 'navigator', {
        value: previousNavigator,
        configurable: true,
      });
      clearPlayerSettingsCache();
    },
  };
}

function makePointer(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { pointerId: 1, clientX: 0, clientY: 0, preventDefault: vi.fn(), ...overrides };
}

describe('mobile deck held D-pad', () => {
  let dom: ReturnType<typeof installDom>;
  beforeEach(() => {
    dom = installDom();
  });
  afterEach(() => {
    dom.restore();
    vi.useRealTimers();
  });

  it('presses on pointerdown and releases on pointerup for the same axis', () => {
    const onDirection = vi.fn();
    const onDirectionRelease = vi.fn();
    const controls = createMobileControls({
      onDirection,
      onDirectionRelease,
      onTogglePause: vi.fn(),
    });
    const up = dom.body.findAll((element) => element.getAttribute('aria-label') === 'Move up')[0]!;
    up.dispatch('pointerdown', makePointer({ pointerId: 7 }));
    expect(onDirection).toHaveBeenCalledWith(0, -1);
    // A different pointer lifting must not release a held axis.
    up.dispatch('pointerup', makePointer({ pointerId: 99 }));
    expect(onDirectionRelease).not.toHaveBeenCalled();
    up.dispatch('pointerup', makePointer({ pointerId: 7 }));
    expect(onDirectionRelease).toHaveBeenCalledWith(0, -1);
    controls.destroy();
  });

  it('releases on pointercancel', () => {
    const onDirection = vi.fn();
    const onDirectionRelease = vi.fn();
    const controls = createMobileControls({
      onDirection,
      onDirectionRelease,
      onTogglePause: vi.fn(),
    });
    const left = dom.body.findAll(
      (element) => element.getAttribute('aria-label') === 'Move left',
    )[0]!;
    left.dispatch('pointerdown', makePointer({ pointerId: 2 }));
    left.dispatch('pointercancel', makePointer({ pointerId: 2 }));
    expect(onDirection).toHaveBeenCalledWith(-1, 0);
    expect(onDirectionRelease).toHaveBeenCalledWith(-1, 0);
    controls.destroy();
  });

  it('has a quick-save utility button on the deck', () => {
    const onAction = vi.fn();
    const controls = createMobileControls({
      onDirection: vi.fn(),
      onTogglePause: vi.fn(),
      onAction,
    });
    const saveButton = dom.body.findAll(
      (element) => element.getAttribute('aria-label') === 'Quick save',
    )[0]!;
    saveButton.dispatch('pointerdown', makePointer());
    expect(onAction).toHaveBeenCalledWith('save.quick');
    controls.destroy();
  });

  it('without a release callback the D-pad still presses only', () => {
    const onDirection = vi.fn();
    const controls = createMobileControls({ onDirection, onTogglePause: vi.fn() });
    const down = dom.body.findAll(
      (element) => element.getAttribute('aria-label') === 'Move down',
    )[0]!;
    down.dispatch('pointerdown', makePointer());
    down.dispatch('pointerup', makePointer());
    expect(onDirection).toHaveBeenCalledOnce();
    expect(onDirection).toHaveBeenCalledWith(0, 1);
    controls.destroy();
  });

  it('action buttons still fire only on press', () => {
    const onAction = vi.fn();
    const controls = createMobileControls({
      onDirection: vi.fn(),
      onTogglePause: vi.fn(),
      onAction,
    });
    const actionButton = dom.body.findAll((element) =>
      element.className.includes('mobile-controls__action-button--a'),
    )[0]!;
    actionButton.dispatch('pointerdown', makePointer());
    actionButton.dispatch('pointerup', makePointer());
    expect(onAction).toHaveBeenCalledOnce();
    expect(onAction).toHaveBeenCalledWith('interact.confirm');
    controls.destroy();
  });

  it('swipe presses and releases after the hold window', () => {
    vi.useFakeTimers();
    const onDirection = vi.fn();
    const onDirectionRelease = vi.fn();
    const controls = createMobileControls({
      onDirection,
      onDirectionRelease,
      onTogglePause: vi.fn(),
    });
    const swipeLayer = dom.body.findAll((element) =>
      element.className.includes('mobile-controls__swipe-layer'),
    )[0]!;
    swipeLayer.dispatch('pointerdown', makePointer({ clientX: 100, clientY: 100 }));
    swipeLayer.dispatch('pointerup', makePointer({ clientX: 100, clientY: 40 }));
    expect(onDirection).toHaveBeenCalledWith(0, -1);
    expect(onDirectionRelease).not.toHaveBeenCalled();
    vi.advanceTimersByTime(SWIPE_HOLD_MS);
    expect(onDirectionRelease).toHaveBeenCalledWith(0, -1);
    controls.destroy();
  });

  it('destroy removes the container and cancels a pending swipe hold', () => {
    vi.useFakeTimers();
    const onDirectionRelease = vi.fn();
    const controls = createMobileControls({
      onDirection: vi.fn(),
      onDirectionRelease,
      onTogglePause: vi.fn(),
    });
    const swipeLayer = dom.body.findAll((element) =>
      element.className.includes('mobile-controls__swipe-layer'),
    )[0]!;
    swipeLayer.dispatch('pointerdown', makePointer({ clientX: 0, clientY: 0 }));
    swipeLayer.dispatch('pointerup', makePointer({ clientX: 60, clientY: 0 }));
    controls.destroy();
    vi.advanceTimersByTime(SWIPE_HOLD_MS + 100);
    expect(onDirectionRelease).not.toHaveBeenCalled();
    expect(
      dom.body.findAll((element) => element.className.includes('mobile-controls')),
    ).toHaveLength(0);
  });
});
