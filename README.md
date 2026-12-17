# BMS E2E Tests

## Project overview

Playwright end-to-end tests for BMS workflows, including germplasm, lists,
inventory, and studies. Tests run against the BMS development environment in
Chromium, Firefox, or WebKit.

## Setup

Prerequisites: Node.js 20+ and access to the BMS environment with an authorized
account.

```powershell
npm ci
npx playwright install chromium firefox webkit
npm run build
npm run auth
```

Set `BMS_LOGIN_URL` if using a different BMS environment. If needed, configure
the browser proxy with `BMS_PROXY_SERVER`, `BMS_PROXY_USERNAME`,
`BMS_PROXY_PASSWORD`, and `BMS_PROXY_BYPASS`. The test data defaults are in
`src/support/constants/test-data.ts`; override them with the corresponding
`BMS_TEST_*` environment variables when your program data differs.

## Test commands

| Run | Command |
|---|---|
| Chromium, headed (default) | `npm test` |
| Chromium, headed explicitly | `npm test -- --headed` |
| Specific test case | `npm test -- --grep "test title"` |
| Specific spec | `npm test -- src\tests\germplasm\manage-germplasm\germplasm-filters.spec.ts` |
| Four workers | `npm test -- --workers=4` |
| Sign in and save a session | `npm run auth` |
| Open Playwright UI test runner | `npm test --ui` (or `npm test -- --ui`) |
| Chromium, headless | `npx playwright test --config=src/playwright.config.ts --project=chromium` |
| Firefox, headless | `npx playwright test --config=src/playwright.config.ts --project=firefox` |
| WebKit, headless | `npx playwright test --config=src/playwright.config.ts --project=webkit` |

Run `npm run auth` before running tests; subsequent runs reuse the saved
session. If it expires, run `npm run auth` again. The UI runner opens an
interactive test explorer where you can select and run tests. Add `--headed`
to a direct Playwright command to show the browser, or `--workers=4` to set
the worker count. New feature specs should import `test` and `expect` from
`src/support/authenticated-test.ts` to check for the saved session.

Some npm versions warn about `npm test --ui`; use `npm test -- --ui` to pass
the option directly to Playwright without that warning.

## Project structure

```text
src/
  pages/       Page objects for BMS workflows
  support/     Test data, settings, and selectors
  tests/       Playwright setup and feature specs
  util/        Shared test helpers
  playwright.config.ts
  playwright.auth.config.ts
docs/          E2E test documentation
scripts/       Test command launcher
```
