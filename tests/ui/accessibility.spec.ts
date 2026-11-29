import { expect, test } from '@playwright/test';

test.describe('Website Accessibility', () => {
  test('should load the Juice Shop homepage with accessible structure', async ({ page }) => {
    const response = await page.goto('/', { waitUntil: 'domcontentloaded' });

    expect(response, 'Expected an HTTP response from the base URL').not.toBeNull();
    expect(
      response!.status(),
      `Expected HTTP status < 400, received ${response!.status()}`
    ).toBeLessThan(400);

    await expect(page).toHaveTitle(/OWASP Juice Shop/i);
    await expect(page.locator('html')).toHaveAttribute('lang', /.+/);

    const closeWelcomeButton = page.getByRole('button', { name: 'Close Welcome Banner' });
    await closeWelcomeButton.waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
    if (await closeWelcomeButton.isVisible()) {
      await closeWelcomeButton.click();
    }

    await expect(page.locator('app-navbar mat-toolbar')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open Sidenav' })).toBeVisible();
  });
});
