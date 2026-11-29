import { APIRequestContext, expect, Page } from '@playwright/test';
import { createUniqueEmail, registerUser } from '../../api/helpers/auth';

/** Dismisses the Juice Shop welcome banner and cookie consent dialogs if visible. */
export async function dismissOverlays(page: Page): Promise<void> {
  const closeWelcome = page.getByRole('button', { name: 'Close Welcome Banner' });
  await closeWelcome.waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
  if (await closeWelcome.isVisible()) {
    await closeWelcome.click();
  }

  const dismissCookie = page.getByRole('button', { name: 'dismiss cookie message' });
  if (await dismissCookie.isVisible()) {
    await dismissCookie.click();
  }
}

/** Navigates to the homepage and clears initial modal overlays. */
export async function openHome(page: Page): Promise<void> {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await dismissOverlays(page);
}

/**
 * Registers an isolated test customer via API and signs in through the UI login form.
 * Using a fresh account per test keeps UI tests independent without touching shared data.
 */
export async function createAndLoginViaUi(
  page: Page,
  request: APIRequestContext,
  prefix = 'qa_ui'
): Promise<{ email: string; password: string }> {
  const email = createUniqueEmail(prefix);
  const password = 'QaTestPassword123!';
  await registerUser(request, email, password);

  await page.goto('/#/login', { waitUntil: 'domcontentloaded' });
  await dismissOverlays(page);

  await page.getByRole('textbox', { name: 'Text field for the login email' }).fill(email);
  await page.getByRole('textbox', { name: 'Text field for the login password' }).fill(password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();

  await expect(page).toHaveURL(/#\/search/);
  return { email, password };
}
