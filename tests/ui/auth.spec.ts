import { expect, test } from '@playwright/test';
import { createUniqueEmail } from '../api/helpers/auth';
import { createAndLoginViaUi, dismissOverlays } from './helpers/app';

test.describe('Customer Authentication & Registration UI', () =>  {
  test('customer can register a new account via the registration form', async ({ page }) => {
    const email = createUniqueEmail('qa_ui_reg');
    const password = 'QaTestPassword123!';

    await page.goto('/#/register', { waitUntil: 'domcontentloaded' });
    await dismissOverlays(page);

    await page.getByRole('textbox', { name: 'Email address field' }).fill(email);
    await page.getByRole('textbox', { name: 'Field for the password' }).fill(password);
    await page.getByRole('textbox', { name: 'Field to confirm the password' }).fill(password);

const securityQuestion = page.getByRole('combobox', {
  name: 'Selection list for the security question',
});

await securityQuestion.click({ force: true });

const option = page.getByRole('option').first();
await expect(option).toBeVisible({ timeout: 10000 });
await option.click();

await expect(securityQuestion).not.toHaveAttribute('aria-invalid', 'true');

    await page
      .getByRole('textbox', { name: 'Field for the answer to the security question' })
      .fill('TestAnswer');

    await page.getByRole('button', { name: 'Button to complete the registration' }).click();

    await expect(page).toHaveURL(/#\/login/);
    await expect(page.getByText(/Registration completed successfully/i)).toBeVisible();
  });

  test('registered customer can log in and view account menu with logout option', async ({
    page,
    request,
  }) => {
    const { email } = await createAndLoginViaUi(page, request, 'qa_ui_login');

    await page.getByRole('button', { name: 'Show/hide account menu' }).click();
    await expect(page.getByRole('menu')).toContainText(email);
    await expect(page.getByRole('menuitem', { name: /Logout/i })).toBeVisible();
  });

  test('invalid credentials display error message and keep user on login page', async ({ page }) => {
    await page.goto('/#/login', { waitUntil: 'domcontentloaded' });
    await dismissOverlays(page);

    await page
      .getByRole('textbox', { name: 'Text field for the login email' })
      .fill('invalid_qa_user@example.com');
    await page
      .getByRole('textbox', { name: 'Text field for the login password' })
      .fill('WrongPassword123!');
    await page.getByRole('button', { name: 'Login', exact: true }).click();

    await expect(page.locator('.error')).toContainText('Invalid email or password.');
    await expect(page).toHaveURL(/#\/login/);
  });
});
