import { expect, test } from '@playwright/test';
import { openHome } from './helpers/app';

test.describe('Product Catalog & Search UI', () => {
  test('browse catalog renders product cards and pagination summary', async ({ page }) => {
    await openHome(page);

    const productCards = page.locator('mat-card');
    await expect(productCards.first()).toBeVisible();
    expect(await productCards.count()).toBeGreaterThan(0);

    await expect(page.locator('mat-paginator')).toContainText(/1\s*[–-]\s*\d+\s+of\s+\d+/i);
  });

  test('opening a product card displays product details dialog and closes cleanly', async ({ page }) => {
    await openHome(page);

    await page
      .getByRole('button', { name: 'Click for more information about the product' })
      .first()
      .click();

    const dialog = page.locator('mat-dialog-container');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Apple Juice (1000ml)');
    await expect(dialog).toContainText('Reviews');

    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
  });

  test('searching for a matching term filters visible catalog products', async ({ page }) => {
    await openHome(page);

    await page.locator('#searchQuery').click();
    const searchInput = page.locator('#searchQuery input');
    await searchInput.fill('apple');
    await searchInput.press('Enter');

    const productCards = page.locator('mat-card');
    await expect(productCards).toHaveCount(3);
    await expect(page.locator('app-search-result')).toContainText('Apple Juice (1000ml)');
    await expect(page.locator('app-search-result')).toContainText('Apple Pomace');
  });

  test('searching for a nonexistent product displays zero product cards', async ({ page }) => {
    await openHome(page);

    await page.locator('#searchQuery').click();
    const searchInput = page.locator('#searchQuery input');
    await searchInput.fill('zz_no_such_juice_999');
    await searchInput.press('Enter');

    await expect(page.locator('mat-card')).toHaveCount(0);
    await expect(page.locator('.noResult')).toBeVisible();
  });
});
