/**
 * Journey 2 — Choosing single verses
 *
 * Flow:
 *   1. Visit /read
 *   2. Open the verse picker on a chapter tile (Alt+Enter, the keyboard
 *      version of the long press; "choose verses" opens it too)
 *   3. Assert the picker opens
 *   4. Escape closes it
 */
import { test, expect } from '@playwright/test';

test.describe('Journey 2 — Verse selector', () => {

  test('long-press opens verse selector modal', async ({ page }) => {
    await page.goto('/read');
    await expect(page.locator('[aria-label*="chapter"]').first()).toBeVisible({ timeout: 15_000 });

    // Simulate long press via keyboard (Alt+Enter) — more reliable in headless browsers
    const tile = page.locator('button[aria-label*="chapter"]').first();
    await tile.focus();
    await page.keyboard.press('Alt+Enter');

    // Modal should appear
    await expect(page.locator('[role="dialog"]')).toBeVisible({ timeout: 3_000 });

    // Close with Escape
    await page.keyboard.press('Escape');
    await expect(page.locator('[role="dialog"]')).not.toBeVisible({ timeout: 3_000 });
  });
});
