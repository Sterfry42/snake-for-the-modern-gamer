import { describe, it, expect } from 'vitest';
import { getMinecraftControllerAction, getMinecraftKeyAction } from '../keyActions.js';

/**
 * Minecraft-mode key mapping tests.
 *
 * Minecraft mode owns keys the rest of the game claims elsewhere: Q is
 * ability.primary (always consumed by the skill tree), R is ability.context,
 * and F is the fishing rod. This module is the single source of truth for what
 * Minecraft mode claims, so the scene can hand it its keys first.
 *
 * The wise old snake tests everything.
 */

describe('minecraft key actions', () => {
  it('maps Q to place and R to break', () => {
    // Facing-tile-only editing: Q places on the tile in front of the snake,
    // R breaks it. The mouse is no longer a block-editing target.
    expect(getMinecraftKeyAction('q', false)).toEqual({ kind: 'place' });
    expect(getMinecraftKeyAction('r', false)).toEqual({ kind: 'break' });
  });

  it('maps E to eat and X to craft', () => {
    expect(getMinecraftKeyAction('e', false)).toEqual({ kind: 'eat' });
    expect(getMinecraftKeyAction('x', false)).toEqual({ kind: 'craft' });
  });

  it('maps bracket keys to palette cycling', () => {
    expect(getMinecraftKeyAction('[', false)).toEqual({ kind: 'cycle-palette', direction: -1 });
    expect(getMinecraftKeyAction(']', false)).toEqual({ kind: 'cycle-palette', direction: 1 });
  });

  it('maps F/G/H/J to armor slots, helmet first', () => {
    expect(getMinecraftKeyAction('f', false)).toEqual({
      kind: 'armor',
      slot: 'helmet',
      unequip: false,
    });
    expect(getMinecraftKeyAction('g', false)).toEqual({
      kind: 'armor',
      slot: 'chestplate',
      unequip: false,
    });
    expect(getMinecraftKeyAction('h', false)).toEqual({
      kind: 'armor',
      slot: 'leggings',
      unequip: false,
    });
    expect(getMinecraftKeyAction('j', false)).toEqual({
      kind: 'armor',
      slot: 'boots',
      unequip: false,
    });
  });

  it('Shift on an armor key unequips the same slot it equips', () => {
    // Regression: the old inline chain rotated the unequip slots by one, so
    // Shift+F dropped the chestplate instead of the helmet.
    expect(getMinecraftKeyAction('f', true)).toEqual({
      kind: 'armor',
      slot: 'helmet',
      unequip: true,
    });
    expect(getMinecraftKeyAction('g', true)).toEqual({
      kind: 'armor',
      slot: 'chestplate',
      unequip: true,
    });
    expect(getMinecraftKeyAction('h', true)).toEqual({
      kind: 'armor',
      slot: 'leggings',
      unequip: true,
    });
    expect(getMinecraftKeyAction('j', true)).toEqual({
      kind: 'armor',
      slot: 'boots',
      unequip: true,
    });
  });

  it('leaves unclaimed keys to the shared handlers', () => {
    expect(getMinecraftKeyAction('w', false)).toBeNull();
    expect(getMinecraftKeyAction('a', false)).toBeNull();
    expect(getMinecraftKeyAction('f', false)!.kind).toBe('armor');
    expect(getMinecraftKeyAction('tab', false)).toBeNull();
    expect(getMinecraftKeyAction('Escape', false)).toBeNull();
    expect(getMinecraftKeyAction('i', false)).toBeNull();
    expect(getMinecraftKeyAction('Enter', false)).toBeNull();
  });
});

describe('minecraft controller actions', () => {
  it('West (ability.primary) places and North (ability.context) breaks', () => {
    // The controller mirrors the keyboard: Q places, R breaks.
    expect(getMinecraftControllerAction('ability.primary')).toBe('place');
    expect(getMinecraftControllerAction('ability.context')).toBe('break');
  });

  it('ignores everything else', () => {
    expect(getMinecraftControllerAction('interact.confirm')).toBeNull();
    expect(getMinecraftControllerAction('back.cancel')).toBeNull();
    expect(getMinecraftControllerAction('aim.fire')).toBeNull();
  });
});
