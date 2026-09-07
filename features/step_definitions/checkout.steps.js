const { When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

When('the user proceeds to checkout and completes payment with a valid card', async function () {
  const page = this.page;

  await page.goto(`${this.baseUrl}/view_cart`);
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
});

Then('the order should be confirmed', async function () {
  await expect(this.page.getByText('ORDER PLACED!')).toBeVisible();
  await expect(this.page.getByText('Congratulations! Your order has been confirmed!')).toBeVisible();
});
