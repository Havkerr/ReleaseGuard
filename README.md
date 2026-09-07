# ReleaseGuard

A release-readiness gate for [automationexercise.com](https://automationexercise.com)'s checkout flow. Every pull request runs the site's critical journey — login, cart, checkout, payment — and the result is posted straight back to the PR.

## Architecture

```mermaid
flowchart TD
    PR["Pull Request"] --> J1 & J2

    subgraph J1["checkout-payment-gate"]
        direction TB
        A1["Playwright test"] --> A2["verdict-reporter.js\nSTABLE / FLAKY / BROKEN"]
        A2 --> A3["PR comment:\nSAFE_TO_SHIP or NOT_SAFE_TO_SHIP"]
    end

    subgraph J2["bdd-scenarios-gate"]
        direction TB
        B1["Cucumber scenarios"] --> B2["HTML report\n(build artifact)"]
    end

    A3 --> Gate["Both jobs must pass to merge"]
    B2 --> Gate
```

Two jobs, two purposes:

| Job | Runs | Answers |
|---|---|---|
| `checkout-payment-gate` | one Playwright test, as fast as possible | "Is checkout safe to ship *right now*?" |
| `bdd-scenarios-gate` | a Gherkin suite covering login, cart, checkout individually | "Does every step of the journey still work, in plain English anyone can read?" |

## How it works

### 1. The release verdict

`reporter/verdict-reporter.js` watches every test attempt (including retries) and classifies it:

```js
if (finalStatus === 'passed' && !everFailed) {
  classification = 'STABLE';          // passed first try
} else if (finalStatus === 'passed' && everFailed) {
  classification = 'FLAKY';           // failed once, then passed on retry
} else if (finalStatus === 'skipped') {
  classification = 'SKIPPED';
} else {
  classification = 'BROKEN';          // failed on every attempt
}
```

Any `BROKEN` result flips the overall verdict to `NOT_SAFE_TO_SHIP`. The rendered verdict (`report/verdict.md`) is what actually gets posted as the PR comment — it's re-used, not regenerated, so the comment updates in place on every re-run instead of piling up.

### 2. Fast setup, real coverage

The Playwright test needs to be fast and boring — it runs on every PR. So it skips straight past login and cart-add by reusing a captured session instead of driving the UI:

```js
// lib/auth.js
await page.goto(`${BASE_URL}/login`);
await page.fill('[data-qa="login-email"]', email);
await page.fill('[data-qa="login-password"]', password);
await page.click('[data-qa="login-button"]');

const storageState = await context.storageState();   // captured once...
return browser.newContext({ storageState });          // ...and reused everywhere
```

`lib/cart-setup.js` does the same trick for the cart, via a direct `GET /add_to_cart/{id}` request instead of clicking through product pages.

This is *why the BDD suite exists*: login and add-to-cart are real, important user flows, but the fast test above never actually exercises them through the UI. The Gherkin scenarios do.

### 3. Plain-English scenarios, real automation

Every `.feature` file reads like a spec; every line maps to one function in `features/step_definitions/`.

```gherkin
# features/checkout-payment.feature
Background:
  Given the user is logged in
  And the user has 1 item in the cart

Scenario: Logged-in user can pay and receive an order confirmation
  When the user proceeds to checkout and completes payment with a valid card
  Then the order should be confirmed
```

```js
// features/step_definitions/auth.steps.js
Given('the user is logged in', async function () {
  this.context = await getAuthenticatedContext(this.browser);  // same fast bypass as above
  this.page = await this.context.newPage();
});
```

Steps like `the user is logged in` are written once and reused across features — `cart.feature` and `checkout-payment.feature` both start from it, so there's a single place to fix if the login flow ever changes.

## Project structure

```
.
├── tests/critical/checkout-payment.spec.js   # the release-gate test
├── playwright.config.js                      # test runner config + verdict-reporter
├── reporter/verdict-reporter.js               # STABLE/FLAKY/BROKEN -> SAFE_TO_SHIP
├── lib/
│   ├── config.js                              # BASE_URL, requireCredentials()
│   ├── auth.js                                # fast login bypass (storageState)
│   └── cart-setup.js                          # fast cart-seed bypass (direct API)
├── features/                                  # Gherkin BDD suite
│   ├── *.feature
│   ├── step_definitions/                      # reusable Given/When/Then steps
│   └── support/world.js                       # browser lifecycle
├── cucumber.js                                 # Cucumber config
└── .github/workflows/critical-path-gate.yml    # both CI jobs
```

## Getting started

```bash
npm install
cp .env.example .env   # add TEST_USER_EMAIL / TEST_USER_PASSWORD for a real test account
```

```bash
npm test            # Playwright critical-path gate
npm run report       # open its HTML report

npm run test:bdd     # Gherkin scenarios (login, cart, checkout)
                      # HTML report -> report/cucumber-report.html
```

## Adding a new scenario

1. Write it as a `.feature` file under `features/`, reusing existing steps where you can:
   - `Given the user is logged in`
   - `Given the user has {int} item(s) in the cart`
2. If no step fits, add one to the matching `*.steps.js` file — write it so the *next* scenario can reuse it too.

## CI

`.github/workflows/critical-path-gate.yml`, on every PR:

- **`checkout-payment-gate`** — runs the Playwright test, uploads `report/` + `playwright-report/`, posts the verdict as a PR comment.
- **`bdd-scenarios-gate`** — runs `npm run test:bdd`, uploads the HTML report. Fails the job directly on any scenario failure — independent of the verdict system above.
