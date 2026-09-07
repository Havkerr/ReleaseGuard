const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { requireCredentials } = require('../../lib/config');
const { getAuthenticatedContext } = require('../../lib/auth');

async function login(page, email, password) {
  await page.goto('/login');
  await page.fill('[data-qa="login-email"]', email);
  await page.fill('[data-qa="login-password"]', password);
  await page.click('[data-qa="login-button"]');
}

When('the user logs in with valid credentials', async function () {
  const { email, password } = requireCredentials();
  await login(this.page, email, password);
});

When('the user attempts to log in with {string} and {string}', async function (email, password) {
  await login(this.page, email, password);
});

Then('the user should be logged in', async function () {
  await expect(this.page.locator('a:has-text("Logout")')).toBeVisible();
});

Then('the user should see a login error', async function () {
  await expect(this.page.getByText('Your email or password is incorrect!')).toBeVisible();
});

Given('the user is logged in', async function () {
  await this.context.close();
  this.context = await getAuthenticatedContext(this.browser);
  this.page = await this.context.newPage();
});
