import { expect, test, type Page } from '@playwright/test';

/**
 * Minecraft-mode input smoke test.
 *
 * Right-click is the one interaction a browser cannot fully own — the context
 * menu tries to steal it — so this spec clicks a real right mouse button on
 * the game canvas and asserts a block actually gets placed. It also smoke-tests
 * the keys Minecraft mode claims (Q/R/E/X, palette cycling, and the armor
 * keys), which used to be swallowed by the skill tree's ability bindings
 * before Minecraft ever saw them.
 *
 * The wise old snake tests everything.
 */

test.describe('minecraft mode input smoke', () => {
  test('places blocks with right-click and survives the claimed keys', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto('');
    await waitForE2EBridge(page);
    await page.evaluate(async () => {
      await window.snakeE2E!.startRun();
    });
    for (let choice = 0; choice < 3; choice++) await page.keyboard.press('Enter');
    await expect
      .poll(() => page.evaluate(() => window.snakeE2E!.getLifecycle().actorTicks))
      .toBeGreaterThan(0);

    // Enter Minecraft mode and stock up on building material.
    await page.evaluate(() => window.snakeE2E!.toggleMinecraftMode());
    await page.evaluate(() => window.snakeE2E!.grantMinecraftItem('dirt', 5));
    expect(await page.evaluate(() => window.snakeE2E!.getMinecraftItemCount('dirt'))).toBe(5);

    // Right-click the tile the snake is standing on: that tile is always
    // empty and walkable, so placement must succeed and consume one dirt.
    const head = await page.evaluate(() => window.snakeE2E!.getSnakeHead());
    expect(head).not.toBeNull();
    const screen = await page.evaluate(
      (args: { hx: number; hy: number }) => window.snakeE2E!.tileToScreen(args.hx, args.hy),
      { hx: head!.x, hy: head!.y },
    );
    await clickLogicalCanvasPoint(page, screen.x, screen.y, 'right');
    await expect
      .poll(() => page.evaluate(() => window.snakeE2E!.getMinecraftItemCount('dirt')))
      .toBe(4);

    // The keys Minecraft mode claims must run without crashing the page.
    for (const key of ['q', 'r', 'e', 'x', '[', ']', 'f', 'g', 'h', 'j']) {
      await page.keyboard.press(key);
    }
    expect(errors).toEqual([]);
  });
});

function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function clickLogicalCanvasPoint(
  page: Page,
  x: number,
  y: number,
  button: 'left' | 'right' = 'left',
): Promise<void> {
  const canvas = page.locator('#game-shell canvas');
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error('Game canvas has no visible bounds.');
  await page.mouse.click(bounds.x + (x / 768) * bounds.width, bounds.y + (y / 576) * bounds.height, {
    button,
  });
}

async function waitForE2EBridge(page: Page): Promise<void> {
  await expect
    .poll(async () => page.evaluate(() => typeof window.snakeE2E), { timeout: 30_000 })
    .toBe('object');
}

declare global {
  interface Window {
    snakeE2E?: {
      startRun(): Promise<void>;
      getLifecycle(): { actorTicks: number };
      getSnakeHead(): { x: number; y: number; roomId: string } | null;
      toggleMinecraftMode(): void;
      grantMinecraftItem(itemId: string, count?: number): void;
      getMinecraftItemCount(itemId: string): number;
      tileToScreen(tileX: number, tileY: number): { x: number; y: number };
    };
  }
}