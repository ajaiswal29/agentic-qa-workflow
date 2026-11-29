import { expect, test } from '@playwright/test';
import { openHome } from '../ui/helpers/app';

test.describe('[DEMO] Isolated Triage Failure Demo', () => {
  test('catalog displays promotional price 0.99 for Apple Juice (1000ml)', async ({ page }) => {
    await openHome(page);

    const firstProductCard = page.locator('mat-card').first();
    await expect(firstProductCard).toBeVisible();
    await expect(firstProductCard).toContainText('Apple Juice (1000ml)');

    // Deliberate demo assertion mismatch (live catalog renders 1.99¤) so Playwright
    // produces genuine failure evidence, screenshot, and error context for Phase 4 triage.
    await expect(firstProductCard).toContainText('0.99¤', { timeout: 3000 });
  });
});
