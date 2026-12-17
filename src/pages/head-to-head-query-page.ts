import type { Page } from '@playwright/test';
import { Sidebar } from './sidebar';

export class HeadToHeadQueryPage {
  constructor(private readonly page: Page) {}

  async open() {
    await new Sidebar(this.page).openTool('Queries', 'Head to Head Query');
  }

  get next() {
    return this.page.getByRole('button', { name: 'Next', exact: true });
  }

  get selectTraits() {
    return this.page.getByRole('button', { name: 'Select the traits' });
  }

  get displayResults() {
    return this.page.getByRole('button', { name: 'Display the results' });
  }
}
