import type { Page } from '@playwright/test';
import { Filters } from './filters';
import { Sidebar } from './sidebar';

export class StudiesPage {
  readonly filters: Filters;

  constructor(private readonly page: Page) {
    this.filters = new Filters(page);
  }

  async open() {
    await new Sidebar(this.page).openTool('Studies', 'Manage Studies');
  }

  get firstStudyLink() {
    return this.page.locator('table tbody tr td:first-child a').first();
  }

  get studyNames() {
    return this.page.locator('table tbody tr td:first-child a');
  }

  studyLink(name: string) {
    return this.page.getByRole('link', { name, exact: true });
  }

  async applyMeansOnly() {
    await this.filters.button('With Means Data Only').click();
    await this.page.getByRole('checkbox', { name: 'With Means Data Only' }).check();
    await this.filters.applyButton.click();
  }

  async browse() {
    await this.page.getByRole('link', { name: 'Browse', exact: true }).click();
  }

  get browseDialog() {
    return this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: 'Browse for studies' })
    });
  }

  async openSelectedStudy() {
    await this.browseDialog.locator('button').filter({ hasText: /^Open$/ }).click();
  }

  get noStudySelectedMessage() {
    return this.page.locator('[role="alert"]').getByText('Please choose a study.');
  }

  async cancelBrowse() {
    await this.browseDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  }
}
