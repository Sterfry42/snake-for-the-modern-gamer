import { expect, test, type Page } from '@playwright/test';

/**
 * Minecraft-mode input smoke test.
 *
 * Block editing is facing-tile-only and keyboard-driven now: R breaks the
 * tile in front of the snake, Q places on it. This spec proves one keypress
 * moves the snake exactly one tile (the claimed-key fallthrough used to fire
 * every direction twice), round-trips a dirt block through Q and R in a real
 * browser, and smoke-tests every key Minecraft mode claims — which used to be
 * swallowed by the skill tree's ability bindings.
 *
 * The wise old snake tests everything.
 */

test.describe('minecraft mode input smoke', () => {
  test('moves one tile per press and round-trips blocks through Q and R', async ({ page }) => {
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

    // One keypress must move the snake exactly one tile. The claimed-key
    // branch used to fall through to the manual-hold handler, so one press
    // fired two manual turns and the snake slid two tiles. Try each direction
    // until one is open; the first move that lands must be exactly one tile.
    const before = await page.evaluate(() => window.snakeE2E!.getSnakeHead());
    expect(before).not.toBeNull();
    let movedOneTile = false;
    for (const key of ['d', 's', 'a', 'w']) {
      await page.keyboard.press(key);
      await page.waitForTimeout(250);
      const after = await page.evaluate(() => window.snakeE2E!.getSnakeHead());
      if (after && (after.x !== before.x || after.y !== before.y)) {
        expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBe(1);
        movedOneTile = true;
        break;
      }
    }
    expect(movedOneTile).toBe(true);

    // Q places dirt on the facing tile and R breaks it back into the
    // inventory: a full round trip through the facing-tile actions. Terrain
    // varies, so walk a direction until the round trip lands cleanly.
    let roundTripOk = false;
    for (const key of ['d', 's', 'a', 'w']) {
      await page.keyboard.press(key);
      await page.waitForTimeout(150);
      await page.keyboard.press('r'); // clear the facing tile
      await page.waitForTimeout(150);
      await page.keyboard.press('q'); // place dirt there
      await page.waitForTimeout(150);
      if ((await getDirtCount(page)) === 4) {
        roundTripOk = true;
        break;
      }
    }
    expect(roundTripOk).toBe(true);

    // R mines the placed block back into the inventory.
    await page.keyboard.press('r');
    await expect.poll(() => getDirtCount(page)).toBe(5);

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

async function getDirtCount(page: Page): Promise<number> {
  return page.evaluate(() => window.snakeE2E!.getMinecraftItemCount('dirt'));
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
    };
  }
}
