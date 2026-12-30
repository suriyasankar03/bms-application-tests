import type { Page } from '@playwright/test';
import { registerFeedbackDialogHandler } from '../util/utils';

// Selectors are unverified guesses based on the supplied test-case wording.
export class TopLinksPage {
  constructor(private readonly page: Page) {}

  async openLink(name: string | RegExp) {
    await registerFeedbackDialogHandler(this.page);
    await this.page.getByRole('link', { name }).first().click();
  }

  get dialog() {
    return this.page.getByRole('dialog');
  }

  get filterTableToggle() {
    return this.page.getByText('Filter table', { exact: true });
  }

  get tableRows() {
    return this.page.locator('table:visible tbody tr');
  }

  async openSiteAdminTab(name: 'Users' | 'Roles') {
    await this.openLink(/site admin/i);
    await this.page.getByRole('link', { name, exact: true }).click();
  }

  get locationSearchInput() {
    return this.page.getByRole('textbox', { name: /location/i }).first();
  }

  get fieldmapNotification() {
    return this.page.getByText(/pin.*location|location.*map/i).first();
  }
}
