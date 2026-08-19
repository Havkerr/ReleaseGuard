const { requireCredentials, BASE_URL } = require('./config');

/**
 * automationexercise.com has no bearer-token auth API — /api/verifyLogin only validates
 * credentials, and its real /login form is behind Django CSRF + Cloudflare bot protection that
 * rejects non-browser POSTs. So the "auth token" here is a captured session (storageState):
 * log in through a real browser ONCE, then hand that state to fresh contexts so the critical-path
 * test never performs a UI login itself.
 */
async function captureAuthenticatedState(browser) {
  const { email, password } = requireCredentials();
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/login`);
  await page.fill('[data-qa="login-email"]', email);
  await page.fill('[data-qa="login-password"]', password);
  await page.click('[data-qa="login-button"]');
  await page.waitForLoadState('networkidle');

  const loggedIn = await page.locator('a:has-text("Logout")').count();
  if (loggedIn === 0) {
    await context.close();
    throw new Error('Token setup failed: login did not succeed (check TEST_USER_EMAIL/TEST_USER_PASSWORD).');
  }

  const storageState = await context.storageState();
  await context.close();
  return storageState;
}

async function getAuthenticatedContext(browser) {
  const storageState = await captureAuthenticatedState(browser);
  return browser.newContext({ storageState });
}

module.exports = { getAuthenticatedContext };
