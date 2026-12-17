import { expect, type Page } from '@playwright/test';
import { loginUrl } from '../support/constants/settings';

export class LoginPage {
  constructor(private readonly page: Page) {}

  async open() {
    await this.page.goto(loginUrl);
  }

  async waitForSignIn(timeout = 240_000) {
    const origin = new URL(loginUrl).origin;
    await this.page.waitForURL(url =>
      url.origin === origin &&
      url.pathname === '/ibpworkbench/main/app/' &&
      url.hash.startsWith('#/programs/'), { timeout });
    await expect(this.page.getByRole('button', { name: 'Launch', exact: true })).toBeVisible({ timeout: 30_000 });
  }
}
