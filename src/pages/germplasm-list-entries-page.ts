import { GermplasmListsPage } from './germplasm-lists-page';
import type { TextMatchType } from './filters';

type EntryColumn = 'ENTRY_NO' | 'GID' | 'DESIGNATION';

export class GermplasmListEntriesPage {
  constructor(private readonly lists: GermplasmListsPage) {}

  private column(name: EntryColumn) {
    return this.lists.entriesTable.getByRole('columnheader', { name: new RegExp(`^${name}`) });
  }

  async openFilter(name: EntryColumn) {
    if (!await this.filter.isVisible()) {
      await this.column(name).locator('i.fa-filter').click();
    }
  }

  private get filter() {
    return this.lists.entriesTable.getByRole('tooltip');
  }

  async fillGid(value: string) {
    await this.filter.getByRole('textbox', { name: 'comma-separated values' }).fill(value);
  }

  async fillEntryNumber(value: string) {
    await this.filter.getByRole('textbox', { name: 'Contains Text' }).fill(value);
  }

  async fillDesignation(value: string, matchType: TextMatchType = 'Exact Match') {
    await this.filter.getByRole('radio', { name: matchType }).check();
    await this.filter.getByRole('textbox', { name: 'Search Text' }).fill(value);
  }

  get apply() {
    return this.filter.getByRole('button', { name: 'Apply', exact: true });
  }

  async reset() {
    await this.filter.getByRole('button', { name: 'Reset', exact: true }).click();
  }

  get entryNumbers() {
    return this.lists.entriesTable.locator('tbody tr td:nth-child(2)');
  }

  get gids() {
    return this.lists.entriesTable.locator('tbody tr td:nth-child(3)');
  }

  get designations() {
    return this.lists.entriesTable.locator('tbody tr td:nth-child(4)');
  }
}
