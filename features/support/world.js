const { chromium } = require('@playwright/test');
const { setWorldConstructor, setDefaultTimeout, World, Before, After, BeforeAll, AfterAll, Status } = require('@cucumber/cucumber');
const { BASE_URL } = require('../../lib/config');

// Default 5s step timeout is too short for real page navigations (e.g. the UI login flow waits
// for networkidle); match playwright.config.js's 30s per-test timeout.
setDefaultTimeout(30 * 1000);

class CustomWorld extends World {
  constructor(options) {
    super(options);
    this.baseUrl = BASE_URL;
    this.browser = null;
    this.context = null;
    this.page = null;
  }
}

setWorldConstructor(CustomWorld);

let sharedBrowser;

BeforeAll(async function () {
  sharedBrowser = await chromium.launch();
});

AfterAll(async function () {
  await sharedBrowser.close();
});

Before(async function () {
  this.browser = sharedBrowser;
  this.context = await sharedBrowser.newContext({ baseURL: BASE_URL });
  this.page = await this.context.newPage();
});

After(async function (testCase) {
  if (testCase.result?.status === Status.FAILED && this.page) {
    const screenshot = await this.page.screenshot();
    this.attach(screenshot, 'image/png');
  }
  await this.context.close();
});
