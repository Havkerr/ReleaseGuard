require('dotenv').config();

const BASE_URL = process.env.BASE_URL || 'https://automationexercise.com';
const TEST_USER_EMAIL = process.env.TEST_USER_EMAIL;
const TEST_USER_PASSWORD = process.env.TEST_USER_PASSWORD;

function requireCredentials() {
  const missing = [];
  if (!TEST_USER_EMAIL) missing.push('TEST_USER_EMAIL');
  if (!TEST_USER_PASSWORD) missing.push('TEST_USER_PASSWORD');
  if (missing.length) {
    throw new Error(
      `Missing required env var(s): ${missing.join(', ')}. ` +
        'Copy .env.example to .env and fill in a real automationexercise.com test account, ' +
        'or set them as CI secrets.'
    );
  }
  return { email: TEST_USER_EMAIL, password: TEST_USER_PASSWORD };
}

module.exports = { BASE_URL, requireCredentials };
