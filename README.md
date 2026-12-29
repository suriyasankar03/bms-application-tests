# BMS E2E Tests

## Project overview

Playwright end-to-end tests for BMS workflows, including germplasm, lists,
inventory, and studies. Tests run against the BMS development environment in
Chromium, Firefox, or WebKit.

## Setup

Prerequisites: Node.js 20.6+ and access to the BMS environment with an
authorized account.

```powershell
npm ci
npx playwright install chromium
npm run build
npm run auth
```

For environment-specific runs, create local profile files from the examples.
Set the actual UAT login URL in `.env.uat`. The Trial profile uses
`https://trial-as.ibp.services/ibpworkbench/main/app/#/login` by default;
optional test data and proxy settings can also be configured separately in
each profile:

```powershell
npm run auth:dev
npm run auth:uat
npm run auth:trial
npm run test:dev
npm run test:uat
npm run test:trial
```

Authentication is saved separately in `.auth/dev/state.json` and
`.auth/uat/state.json` and `.auth/trial/state.json`. If you previously signed
in before the Dev session was moved to its own folder, run `npm run auth:dev`
again. Existing `npm run auth` and `npm test` commands continue to use the
development environment. To pass test options to a profile, use for example
`npm run test:uat -- --grep "test title"`.

For Firefox and WebKit tests, also run `npx playwright install firefox webkit`.

If downloading Playwright's browsers fails behind a proxy (for example, HTTP
407), you can instead use an existing local installation of Google Chrome.
After installing Chrome separately and running `npm ci`, skip
`npx playwright install chromium` and run the following in the same PowerShell
session:

```powershell
$env:BMS_BROWSER = "chrome"
npm run build
npm run auth
npm test
```

`BMS_BROWSER=chrome` also applies to write tests and the Chromium project in the
Playwright UI. It does not change the Firefox or WebKit projects, which still
require their Playwright browser downloads. To return to bundled Chromium, run
`Remove-Item Env:\BMS_BROWSER` and install Chromium as shown above. Chrome is
selected explicitly; there is no automatic fallback if the selected browser is
missing.

Set `BMS_LOGIN_URL` if using a different BMS environment. If needed, configure
the browser proxy with `BMS_PROXY_SERVER`, `BMS_PROXY_USERNAME`,
`BMS_PROXY_PASSWORD`, and `BMS_PROXY_BYPASS`. The test data defaults are in
`src/support/constants/test-data.ts`; override them with the corresponding
`BMS_TEST_*` environment variables when your program data differs.
These browser proxy settings apply to test traffic, not browser downloads;
contact your proxy administrator about download authentication if needed.

## Test commands

All local test executions run in headed mode by default, including direct
Playwright CLI runs.

| Run | Command |
|---|---|
| Chromium, headed (default) | `npm test` |
| Chromium, headed explicitly | `npm test -- --headed` |
| Specific test case | `npm test -- --grep "test title"` |
| Specific spec | `npm test -- src\tests\germplasm\manage-germplasm\germplasm-filters.spec.ts` |
| Four workers | `npm test -- --workers=4` |
| Sign in and save a session | `npm run auth` |
| Open Playwright UI test runner | `npm test --ui` (or `npm test -- --ui`) |
| Direct Playwright CLI run | `npx playwright test --config=src/playwright.config.ts --project=chromium --headed` |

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
