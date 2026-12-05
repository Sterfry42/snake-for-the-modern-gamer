import type Phaser from 'phaser';

const lastColors = new WeakMap<Phaser.GameObjects.Text, string>();

/**
 * Phaser's Text.setColor has no dedupe: every call re-renders the text
 * canvas and re-uploads the GPU texture even when the color is unchanged.
 * Per-frame HUD updates should route their color through here so a steady
 * color costs nothing. The wise old snake never re-renders an apple whose
 * color hasn't changed.
 */
export function setHudTextColor(text: Phaser.GameObjects.Text, color: string): void {
  if (lastColors.get(text) === color) {
    return;
  }
  lastColors.set(text, color);
  text.setColor(color);
}
