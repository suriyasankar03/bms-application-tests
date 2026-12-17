import type { Page } from '@playwright/test';
import { addSearchFilter } from '../util/utils';

export type TextMatchType = 'Starts with' | 'Ends with' | 'Exact Match' | 'Contains';

export class Filters {
  constructor(private readonly page: Page) {}

  button(label: string) {
    return this.page.getByRole('button', { name: new RegExp(`^${label} ::`) });
  }

  async exactMatch(label: string, value: string) {
    await this.match(label, 'Exact Match', value);
  }

  async match(label: string, matchType: TextMatchType, value: string) {
    await this.page.keyboard.press('Escape');
    await this.button(label).click();
    const radio = this.page.getByRole('radio', { name: matchType });
    await radio.check();
    await this.page.getByRole('textbox', { name: 'Search Text' }).fill(value);
    await this.applyButton.click();
    await this.page.keyboard.press('Escape');
  }

  async fillCommaSeparated(label: string, value: string) {
    await this.button(label).click();
    await this.page.getByRole('textbox', { name: 'comma-separated values' }).fill(value);
  }

  async fillGid(value: string) {
    await this.fillCommaSeparated('GID', value);
  }

  async matchText(label: string, value: string, inputName: string) {
    await this.button(label).click();
    await this.page.getByRole('textbox', { name: inputName }).fill(value);
    await this.applyButton.click();
  }

  async commaSeparated(label: string, value: string) {
    await this.fillCommaSeparated(label, value);
    await this.applyButton.click();
  }

  async gid(value: string) {
    await this.commaSeparated('GID', value);
  }

  async add(label: string) {
    if (await this.button(label).count()) {
      return;
    }
    await addSearchFilter(this.page, label);
  }

  async fillGidRange(from: string, to: string) {
    await this.button('GID Range').click();
    await this.page.getByRole('spinbutton', { name: 'From' }).fill(from);
    await this.page.getByRole('spinbutton', { name: 'To' }).fill(to);
  }

  get applyButton() {
    return this.page.getByRole('button', { name: 'Apply', exact: true });
  }

  async reset() {
    await this.page.getByRole('button').filter({ hasText: /Reset all filters/ }).click();
  }

  get noRecords() {
    return this.page.getByRole('cell', { name: 'No records found' });
  }
}
