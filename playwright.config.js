const { defineConfig } = require('@playwright/test');
const { BASE_URL } = require('./lib/config');

module.exports = defineConfig({
  testDir: './tests/critical',
  timeout: 30_000,
  retries: 2,
  workers: 1,
  reporter: [
    ['list'],
    ['./reporter/verdict-reporter.js'],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
  ],
});
