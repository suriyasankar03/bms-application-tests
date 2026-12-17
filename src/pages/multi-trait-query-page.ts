import type { Page } from '@playwright/test';
import { Sidebar } from './sidebar';

export class MultiTraitQueryPage {
  constructor(private readonly page: Page) {}

  async open() {
    await new Sidebar(this.page).openTool('Queries', 'Multi-Trait Query');
  }

  async nextFromIntroduction() {
    await this.page.getByRole('region', { name: 'Introduction' }).getByRole('button', { name: 'Next' }).click();
  }

  get traits() {
    return this.page.getByRole('region', { name: 'Select the traits' });
  }

  get displayResults() {
    return this.page.getByRole('button', { name: 'Display the results' });
  }
}
