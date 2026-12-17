import { test as setup } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { authFile, myStudiesUrl } from '../support/constants/settings';
import { LoginPage } from '../pages/login-page';

setup('sign in and save the browser session', async ({ page, browser }) => {
  setup.setTimeout(300_000);
  const login = new LoginPage(page);
  await login.open();
  console.log('Sign in in the browser window to save your session.');
  await login.waitForSignIn();
  const state = await page.context().storageState({ indexedDB: true });
  const verification = await browser.newContext({ storageState: state });
  try {
    const restoredPage = await verification.newPage();
    await restoredPage.goto(myStudiesUrl);
    await new LoginPage(restoredPage).waitForSignIn(30_000);
  } finally {
    await verification.close();
  }
  await mkdir(path.dirname(authFile), { recursive: true });
  await page.context().storageState({ path: authFile, indexedDB: true });
  console.log('Authentication complete. Run "npm test" to start the tests.');
});
