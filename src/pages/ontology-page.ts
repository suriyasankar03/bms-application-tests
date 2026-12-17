import type { Page } from '@playwright/test';
import { Filters } from './filters';
import { Sidebar } from './sidebar';

export class OntologyPage {
  readonly filters: Filters;

  constructor(private readonly page: Page) {
    this.filters = new Filters(page);
  }

  async open() {
    await new Sidebar(this.page).openTool('Crop Administration', 'Manage Ontologies');
  }

  get heading() {
    return this.page.getByRole('heading', { name: 'Manage Ontologies' });
  }

  get rows() {
    return this.page.locator('table tbody tr');
  }

  get details() {
    return this.page.getByRole('dialog');
  }
}
