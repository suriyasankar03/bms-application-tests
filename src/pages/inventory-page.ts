import type { Page } from '@playwright/test';
import { addSearchFilter } from '../util/utils';
import { inventorySelectors } from '../support/selectors/inventory/selectors';
import { Filters } from './filters';
import { Sidebar } from './sidebar';

export class InventoryPage {
  readonly filters: Filters;

  constructor(private readonly page: Page) {
    this.filters = new Filters(page);
  }

  async open() {
    await new Sidebar(this.page).openTool('Inventory', 'Manage Inventory');
  }

  async filterGid(gid: string) {
    if (await this.filters.button('GID').count() === 0) {
      await addSearchFilter(this.page, 'GID');
    }
    await this.filters.gid(gid);
  }

  get rows() {
    return this.page.locator('table tbody tr');
  }

  get lotRows() {
    return this.page.locator(inventorySelectors.lotCheckboxRow);
  }

  get lotIds() {
    return this.lotRows.locator('td:nth-child(2)');
  }

  get gids() {
    return this.lotRows.locator('td:nth-child(5)');
  }
}
