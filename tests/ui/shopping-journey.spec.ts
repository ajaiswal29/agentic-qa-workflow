import { expect, test } from '@playwright/test';
import { createAndLoginViaUi } from './helpers/app';

test.describe('Customer Shopping Cart & Checkout E2E', () => {
  test('authenticated customer can add a product to the basket and view it in cart', async ({
    page,
    request,
  }) => {
    await createAndLoginViaUi(page, request, 'qa_ui_cart_add');

    await page.getByRole('button', { name: 'Add to Basket' }).first().click();

    const cartButton = page.getByRole('button', { name: 'Show the shopping cart' });
    await expect(cartButton).toContainText('1');

    await cartButton.click();
    await expect(page).toHaveURL(/#\/basket/);

    const basketRows = page.locator('mat-row');
    await expect(basketRows).toHaveCount(1);
    await expect(basketRows.first()).toContainText('Apple Juice (1000ml)');
    await expect(page.locator('#checkoutButton')).toBeEnabled();
  });

  test('customer can increment, decrement, and remove an item from the basket', async ({
    page,
    request,
  }) => {
    await createAndLoginViaUi(page, request, 'qa_ui_cart_edit');

    await page.getByRole('button', { name: 'Add to Basket' }).first().click();
    await expect(page.getByRole('button', { name: 'Show the shopping cart' })).toContainText('1');

    await page.getByRole('button', { name: 'Show the shopping cart' }).click();
    await expect(page).toHaveURL(/#\/basket/);

    const row = page.locator('mat-row').first();
    await expect(row).toBeVisible();

    const plusButton = row.locator('button:has(svg.fa-plus-square)');
    const minusButton = row.locator('button:has(svg.fa-minus-square)');
    const deleteButton = row.locator('button:has(svg.fa-trash-alt)');

    await plusButton.click();
    await expect(page.getByRole('button', { name: 'Show the shopping cart' })).toContainText('2');

    await minusButton.click();
    await expect(page.getByRole('button', { name: 'Show the shopping cart' })).toContainText('1');

    await deleteButton.click();
    await expect(page.locator('mat-row')).toHaveCount(0);
    await expect(page.locator('#checkoutButton')).toBeDisabled();
  });

  test('customer completes end-to-end checkout from basket to order confirmation', async ({
    page,
    request,
  }) => {
    await createAndLoginViaUi(page, request, 'qa_ui_checkout');

    // Add first product and proceed to basket
    await page.getByRole('button', { name: 'Add to Basket' }).first().click();
    await expect(page.getByRole('button', { name: 'Show the shopping cart' })).toContainText('1');
    await page.getByRole('button', { name: 'Show the shopping cart' }).click();
    await expect(page).toHaveURL(/#\/basket/);

    // Start checkout -> Add shipping address
    await page.locator('#checkoutButton').click();
    await expect(page).toHaveURL(/#\/address\/select/);

    await page.getByRole('button', { name: /Add New Address/i }).click();
    await expect(page).toHaveURL(/#\/address\/create/);

    await page.getByPlaceholder('Please provide a country.').fill('United States');
    await page.getByPlaceholder('Please provide a name.').fill('QA Lead Tester');
    await page.getByPlaceholder('Please provide a mobile number.').fill('5551234567');
    await page.getByPlaceholder('Please provide a ZIP code.').fill('10001');
    await page.getByPlaceholder('Please provide an address.').fill('123 Main Street');
    await page.getByPlaceholder('Please provide a city.').fill('New York');
    await page.getByRole('button', { name: /Submit/i }).click();

    await expect(page).toHaveURL(/#\/address\/select/);
    await page.locator('mat-radio-button').first().click();
    await page.getByRole('button', { name: /Continue/i }).click();

    // Select delivery method
    await expect(page).toHaveURL(/#\/delivery-method/);
    await page.locator('mat-radio-button').first().click();
    await page.locator('button.nextButton').click();

    // Add payment card and continue to order summary
    await expect(page).toHaveURL(/#\/payment\/shop/);
    await page.getByText('Add new card').click();
    const cardPanel = page.locator('mat-expansion-panel').first();
    await cardPanel.getByLabel('Name').fill('QA Lead Tester');
    await cardPanel.getByLabel('Card Number').fill('4111111111111111');
    await cardPanel.getByLabel('Expiry Month').selectOption('12');
    await cardPanel.getByLabel('Expiry Year').selectOption('2085');
    await cardPanel.getByRole('button', { name: /Submit/i }).click();

    await page.locator('mat-radio-button').first().click();
    await page.locator('button.nextButton').click();

    // Finalize order
    await expect(page).toHaveURL(/#\/order-summary/);
    await page.locator('#checkoutButton').click();

    await expect(page).toHaveURL(/#\/order-completion/);
    await expect(page.getByText(/Thank you for your purchase!/i)).toBeVisible();
  });
});
