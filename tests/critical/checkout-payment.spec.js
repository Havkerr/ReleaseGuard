const { test, expect } = require('@playwright/test');
const { getAuthenticatedContext } = require('../../lib/auth');
const { seedCart } = require('../../lib/cart-setup');

// The one critical process watched by this system: Checkout -> Payment -> Order confirmation.
// Everything needed to reach it (login, cart contents) is set up via the captured session
// ("auth token") in lib/auth.js and lib/cart-setup.js, not by walking through that UI here.
test.describe('checkout and payment', () => {
  let context;
  let page;

  test.beforeAll(async ({ browser }) => {
    context = await getAuthenticatedContext(browser);
    await seedCart(context, [1]);
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('a logged-in user can pay and receive an order confirmation', async () => {
    page = await context.newPage();

    await page.goto('/view_cart');
    await expect(page.locator('#cart_info_table tbody tr')).toHaveCount(1);

    await page.locator('.check_out').click();
    await page.waitForURL('**/checkout');

    await page.locator('a:has-text("Place Order")').click();
    await page.waitForURL('**/payment');

    await page.fill('[data-qa="name-on-card"]', 'Claude Guard');
    await page.fill('[data-qa="card-number"]', '4111111111111111');
    await page.fill('[data-qa="cvc"]', '123');
    await page.fill('[data-qa="expiry-month"]', '12');
    await page.fill('[data-qa="expiry-year"]', '2030');
    await page.locator('[data-qa="pay-button"]').click();

    await page.waitForURL('**/payment_done/**');
    await expect(page.getByText('ORDER PLACED!')).toBeVisible();
    await expect(page.getByText('Congratulations! Your order has been confirmed!')).toBeVisible();
  });
});
