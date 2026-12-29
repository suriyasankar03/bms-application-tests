import { expect, type Locator, type Page } from '@playwright/test';
import { GermplasmManagerPage } from '../pages/germplasm-manager-page';
import { Filters, type TextMatchType } from '../pages/filters';
import { addSearchFilter } from './utils';

export async function prepareGermplasmManager(page: Page) {
  const manager = new GermplasmManagerPage(page);
  await manager.prepare();
  await expect(manager.firstGidLink).toBeVisible();
}

export async function distinctNumericValues(locator: Locator, limit: number) {
  return [...new Set((await locator.allTextContents()).map(value => value.trim()))]
    .filter(value => /^\d+$/.test(value))
    .slice(0, limit);
}

export async function containsOnlyValues(locator: Locator, expected: readonly string[]) {
  const actual = (await locator.allTextContents()).map(value => value.trim());
  return expected.every(value => actual.includes(value)) && actual.every(value => expected.includes(value));
}

export async function exerciseTextMatchModes(
  apply: (matchType: TextMatchType, value: string) => Promise<void>,
  knownValue: string,
  matchingResult: Locator
) {
  const matchTypes: TextMatchType[] = ['Starts with', 'Ends with', 'Contains'];

  for (const matchType of matchTypes) {
    const midpoint = Math.floor(knownValue.length / 2);
    const query = matchType === 'Starts with'
      ? knownValue.slice(0, Math.max(1, midpoint))
      : matchType === 'Ends with'
        ? knownValue.slice(midpoint)
        : knownValue.slice(0, Math.min(4, knownValue.length));

    await apply(matchType, query);
    await expect(matchingResult).toBeVisible();
  }
}

export async function searchByOptionNames(page: Page) {
  const searchBy = page.getByRole('combobox', { name: 'Search by' });
  return (await searchBy.locator('option').allTextContents())
    .map(option => option.trim())
    .filter(option => option && !/^please choose$/i.test(option));
}

export async function toggleFilterTable(page: Page) {
  await page.getByText('Filter table', { exact: true }).click();
}

export async function removeOptionalFilter(filters: Filters, label: string) {
  await filters.button(label).locator('.fa-times-circle').click();
}

export function pageSizeSelect(page: Page) {
  return page.locator('select').filter({ has: page.locator('option[value="20"]') });
}

export function selectAllCheckbox(page: Page) {
  return page.locator('#check-select-all');
}

export function selectedCount(page: Page) {
  return page.locator('[jhitranslate="common.selected"] + span');
}

export async function openActionsMenu(page: Page) {
  await page.getByRole('button', { name: 'Actions', exact: true }).first().click();
  return page.locator('.dropdown-menu.show');
}

export async function exerciseSearchByOptions(page: Page, filters: Filters) {
  const options = await searchByOptionNames(page);

  expect(options.length, 'At least one Search by filter should be available.').toBeGreaterThan(0);

  for (const option of options) {
    await addSearchFilter(page, option);
    const filterButton = filters.button(option);
    await expect(filterButton).toBeVisible();
    await filterButton.click();

    const dialog = page.locator('[role="dialog"]:visible').last();
    if (await dialog.count()) {
      const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
      if (await cancel.isVisible().catch(() => false)) {
        await cancel.click();
      } else {
        await page.keyboard.press('Escape');
      }
    } else {
      await expect(filters.applyButton).toBeVisible();
      await page.keyboard.press('Escape');
    }

    await filters.reset();
    await expect(filterButton).toContainText('All');
  }
}
