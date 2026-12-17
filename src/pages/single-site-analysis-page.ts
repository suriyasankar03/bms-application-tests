import type { Page } from '@playwright/test';
import { Sidebar } from './sidebar';

export class SingleSiteAnalysisPage {
  constructor(private readonly page: Page) {}

  async open() {
    await new Sidebar(this.page).openTool('Studies', 'Single-Site Analysis');
  }

  get browse() {
    return this.page.getByRole('link', { name: 'Browse', exact: true });
  }

  get continueButton() {
    return this.page.getByRole('button', { name: 'Continue' });
  }

  get browser() {
    return this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: 'Browse for studies' })
    });
  }

  async cancelBrowse() {
    await this.browser.getByRole('button', { name: 'Cancel', exact: true }).click();
  }

  async selectStudy(folder: string, name: string) {
    await this.browse.click();
    await this.browser.getByRole('treeitem', { name: 'Studies', exact: true })
      .getByRole('button').first().click();
    await this.browser.getByRole('treeitem', { name: folder, exact: true })
      .getByRole('button').first().click();
    await this.browser.getByRole('treeitem', { name, exact: true }).click();
    await this.browser.locator('button').filter({ hasText: /^Open$/ }).click();
  }

  get selectedStudy() {
    return this.page.getByText('Study Name:', { exact: true }).locator('../..');
  }

  get optionsHeading() {
    return this.page.getByRole('heading', { name: 'Specify Options for Breeding View Analysis' });
  }

  get analysisName() {
    return this.page.getByRole('heading', { name: /DATA SELECTED FOR ANALYSIS/ })
      .locator('..').getByRole('textbox');
  }

  async back() {
    await this.page.getByRole('button', { name: 'Back', exact: true }).click();
  }
}
