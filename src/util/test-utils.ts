import { expect, type Locator, type Page, type Response } from '@playwright/test';
import { GermplasmManagerPage } from '../pages/germplasm-manager-page';
import { Filters, type TextMatchType } from '../pages/filters';
import type { InventoryPage } from '../pages/inventory-page';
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

export async function chooseAction(page: Page, action: string) {
  const menu = await openActionsMenu(page);
  await menu.getByText(action, { exact: true }).click();
}

export async function pageSizeOptions(page: Page) {
  return (await pageSizeSelect(page).locator('option').allTextContents()).map(value => value.trim());
}

export async function tableHeaders(page: Page) {
  return (await page.locator('table thead').first().getByRole('columnheader').allTextContents())
    .map(header => header.trim()).filter(Boolean);
}

export async function deselectAll(page: Page) {
  await page.getByText(/Deselect all/i).first().click();
}

export function lotCheckboxes(inventory: InventoryPage) {
  return inventory.lotRows.locator('[data-test="lotCheckbox"]');
}

export async function exercisePageSizes(page: Page, rows: () => Locator) {
  const pageSize = pageSizeSelect(page);
  await expect(pageSize).toHaveValue('20');
  expect(await rows().count()).toBeLessThanOrEqual(20);
  const sizes = (await pageSizeOptions(page)).map(Number);
  for (const size of sizes.filter(value => value > 0 && value !== 20)) {
    await pageSize.selectOption({ label: String(size) });
    await expect.poll(() => rows().count()).toBeLessThanOrEqual(size);
    await expect(rows().first()).toBeVisible();
  }
}

export type GermplasmSearchResult = {
  gid: number | string;
  names: string;
  germplasmUUID?: string;
  reference?: string | null;
  locationName?: string;
  locationAbbr?: string;
  methodName?: string;
  lotCount?: number;
};

function isGermplasmSearchResult(value: unknown): value is GermplasmSearchResult {
  return !!value && typeof value === 'object' &&
    'gid' in value && (typeof value.gid === 'number' || typeof value.gid === 'string') &&
    'names' in value && typeof value.names === 'string';
}

export function waitForGermplasmSearch(page: Page, predicate: (url: URL) => boolean = () => true) {
  return page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname.endsWith('/germplasm/search') &&
      response.request().method() === 'GET' && predicate(url);
  });
}

export async function germplasmSearchRecords(response: Response) {
  expect(response.ok(), `Germplasm search returned HTTP ${response.status()}`).toBe(true);
  const body: unknown = await response.json();
  if (!Array.isArray(body) || !body.every(isGermplasmSearchResult)) {
    throw new Error('Germplasm search did not return records with GID and preferred name.');
  }
  return body;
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
