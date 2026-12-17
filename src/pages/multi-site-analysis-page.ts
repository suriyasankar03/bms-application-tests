import type { Page } from '@playwright/test';
import { Sidebar } from './sidebar';

export class MultiSiteAnalysisPage {
  constructor(private readonly page: Page) {}

  async open() {
    await new Sidebar(this.page).openTool('Studies', 'Multi-Site Analysis');
  }

  async openBrowser() {
    await this.page.getByRole('link', { name: 'Browse', exact: true }).click();
  }

  get browser() {
    return this.page.getByRole('dialog');
  }
}
