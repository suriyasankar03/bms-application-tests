import type { Page } from '@playwright/test';
import { Filters } from './filters';
import { Sidebar } from './sidebar';

export class CropSettingsPage {
  readonly filters: Filters;

  constructor(private readonly page: Page) {
    this.filters = new Filters(page);
  }

  async open() {
    await new Sidebar(this.page).openTool('Crop Administration', 'Manage Crop Settings');
  }

  get firstRow() {
    return this.page.locator('table tbody tr').first();
  }
}
