import { expect, type Page } from '@playwright/test';
import { registerFeedbackDialogHandler } from '../util/utils';
import { germplasmListsSelectors } from '../support/selectors/germplasm-lists/selectors';
import { Filters } from './filters';
import { Sidebar } from './sidebar';

export class GermplasmListsPage {
  readonly filters: Filters;

  constructor(private readonly page: Page) {
    this.filters = new Filters(page);
  }

  async open() {
    await this.page.route(/^https:\/\/(?:[^/]+\.)?surveyhero\.com(?:\/|$)/, route => route.abort());
    await registerFeedbackDialogHandler(this.page);
    await new Sidebar(this.page).openTool('Lists', 'Manage Germplasm Lists');
  }

  get firstListLink() {
    return this.page.locator('table tbody tr a').first();
  }

  get browseDialog() {
    return this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: 'Browse for lists' })
    });
  }

  async browse() {
    await this.page.getByRole('link', { name: 'Browse', exact: true }).click();
  }

  get browseConfirm() {
    return this.browseDialog.locator(germplasmListsSelectors.browseConfirm);
  }

  async cancelBrowse() {
    await this.browseDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  }

  async expandBrowseFolders() {
    await expect(this.browseDialog.getByRole('row', { name: /Crop Lists/ })).toBeVisible();
    await expect(this.browseDialog.getByRole('row', { name: /Program Lists/ })).toBeVisible();
    const collapsed = this.browseDialog.locator('tbody tr button:visible:has(chevronrighticon)');
    while (await collapsed.count()) {
      await collapsed.first().click();
    }
  }

  get browseListRows() {
    return this.browseDialog.locator('tbody tr').filter({
      has: this.page.getByRole('cell', { name: 'GERMPLASM LISTS', exact: true })
    });
  }

  browseListName(index: number) {
    return this.browseListRows.nth(index).getByRole('cell').nth(0);
  }

  browseListEntryCount(index: number) {
    return this.browseListRows.nth(index).getByRole('cell').nth(5);
  }

  async selectBrowseList(index: number) {
    await this.browseListRows.nth(index).click();
  }

  async confirmBrowse() {
    await this.browseConfirm.click();
  }

  async openFirstSearchList(minimumEntries: number) {
    await expect(this.filters.button('List Name')).toBeVisible();
    await expect(this.firstListLink).toBeVisible();
    const rows = this.firstListLink.locator('xpath=ancestor::table[1]').locator('tbody tr');
    const count = await rows.count();
    for (let index = 0; index < count; index++) {
      const entries = (await rows.nth(index).getByRole('cell').nth(5).innerText()).trim();
      if (!/^\d+$/.test(entries)) {
        throw new Error(`Invalid entry count in list search: ${entries}`);
      }
      if (Number(entries) >= minimumEntries) {
        await rows.nth(index).getByRole('link').first().click();
        await expect(this.firstEntryGid).toBeVisible();
        return;
      }
    }
    throw new Error(`No germplasm list with at least ${minimumEntries} entries found on the first search page.`);
  }

  get activeListTab() {
    return this.page.locator('a[role="tab"].active');
  }

  get entriesTable() {
    return this.page.locator(germplasmListsSelectors.entriesTable);
  }

  get entryCount() {
    return this.page.locator(germplasmListsSelectors.entryCount).first();
  }

  get entryGidHeader() {
    return this.entriesTable.getByRole('columnheader', { name: /^GID/ });
  }

  get entryDesignationHeader() {
    return this.entriesTable.getByRole('columnheader', { name: /^DESIGNATION/ });
  }

  get firstEntryGid() {
    return this.entriesTable.locator('tbody tr').first().getByRole('cell').nth(2);
  }

  get emptyEntries() {
    return this.entriesTable.getByText('No records found');
  }

  get activeListId() {
    const query = this.page.url().split('?')[1] ?? '';
    return new URLSearchParams(query).get('listId');
  }

  listRow(name: string) {
    return this.page.locator('table tbody tr').filter({
      has: this.page.getByRole('link', { name, exact: true })
    });
  }

  async listColumnValue(name: string, columnName: string) {
    const row = this.listRow(name);
    const headers = await row.locator('xpath=ancestor::table[1]').getByRole('columnheader').allTextContents();
    const columnIndex = headers.findIndex(header => header.trim().toLowerCase().startsWith(columnName.toLowerCase()));
    if (columnIndex < 0) {
      throw new Error(`List search table has no "${columnName}" column.`);
    }
    return (await row.getByRole('cell').nth(columnIndex).innerText()).trim();
  }

  async openList(name: string) {
    await this.listRow(name).getByRole('link', { name, exact: true }).click();
    await this.page.getByRole('tab').filter({ hasText: name }).click();
    await expect(this.entriesTable).toBeVisible();
  }

  async deleteList(name: string) {
    const row = this.listRow(name);
    await expect(row).toHaveCount(1);
    await expect(row.getByRole('cell').nth(1)).toHaveText('Program lists');
    await this.openList(name);
    await expect(this.page.getByRole('tab').filter({ hasText: name })).toBeVisible();
    await this.page.getByRole('button', { name: 'Actions', exact: true }).click();
    await this.page.getByRole('button', { name: 'Delete list', exact: true }).click();
    const confirmation = this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: 'Delete Germplasm List' })
    });
    await expect(confirmation.getByText('Are you sure that you want to delete this list?')).toBeVisible();
    await confirmation.getByRole('button', { name: /Confirm/ }).click();
    await expect(confirmation).toBeHidden();
    await this.filters.exactMatch('List Name', name);
    await expect(this.filters.noRecords).toBeVisible();
  }

  entry(name: string, gid?: string) {
    const row = this.page.locator('table tbody tr').filter({
      has: this.page.getByRole('cell', { name, exact: true })
    });
    return gid ? row.filter({ has: this.page.getByRole('cell', { name: gid, exact: true }) }) : row;
  }
}
