import type { Page } from '@playwright/test';
import { Sidebar } from './sidebar';

export class SampleListsPage {
  constructor(private readonly page: Page) {}

  async open() {
    await new Sidebar(this.page).openTool('Lists', 'Manage Samples Lists');
  }

  get searchDialog() {
    return this.page.getByRole('dialog');
  }

  async openSearch() {
    await this.page.getByRole('link', { name: 'Search', exact: true }).click();
  }

  async searchExact(name: string) {
    const dialog = this.searchDialog;
    await dialog.getByRole('textbox').fill(name);
    await dialog.getByRole('checkbox').check();
    const [response] = await Promise.all([
      this.page.waitForResponse(response => {
        const url = new URL(response.url());
        return url.pathname.endsWith('/sample-lists/search') &&
          url.searchParams.get('searchString') === name &&
          url.searchParams.get('exactMatch') === 'true';
      }),
      dialog.getByRole('button', { name: 'Search', exact: true }).click()
    ]);
    return response;
  }
}
