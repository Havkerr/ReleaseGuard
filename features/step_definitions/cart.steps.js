const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { seedCart } = require('../../lib/cart-setup');

When('the user adds {string} to the cart', async function (productName) {
  await this.page.goto(`${this.baseUrl}/`);

  const tile = this.page.locator('.product-image-wrapper').filter({ hasText: productName }).first();
  await tile.locator('.productinfo .add-to-cart').click();

  await expect(this.page.locator('#cartModal')).toBeVisible();
  await this.page.locator('#cartModal .close-modal').click();
});

Then('the cart should contain {int} item(s)', async function (count) {
  await this.page.goto(`${this.baseUrl}/view_cart`);
  await expect(this.page.locator('#cart_info_table tbody tr')).toHaveCount(count);
});

Given('the user has {int} item(s) in the cart', async function (count) {
  const productIds = Array.from({ length: count }, (_, i) => i + 1);
  await seedCart(this.context, productIds);
});
