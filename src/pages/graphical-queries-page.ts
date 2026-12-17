import type { Page } from '@playwright/test';
import { Sidebar } from './sidebar';

export class GraphicalQueriesPage {
  constructor(private readonly page: Page) {}

  async open() {
    await new Sidebar(this.page).openTool('Queries', 'Graphical Queries');
  }

  get frame() {
    return this.page.locator('iframe').contentFrame();
  }

  get observationLevel() {
    return this.frame.locator('select').filter({ has: this.frame.getByRole('option', { name: 'means' }) });
  }

  get queryType() {
    return this.frame.locator('select').filter({ has: this.frame.getByRole('option', { name: 'Study Comparison' }) });
  }
}
