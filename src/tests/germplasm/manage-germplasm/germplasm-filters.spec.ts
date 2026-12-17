import { type Page } from '@playwright/test';
import { expect, test } from '../../../support/authenticated-test';
import { GermplasmManagerPage } from '../../../pages/germplasm-manager-page';
import { testGid, testName, testUnknownGid, testUnknownGid2, nonNumericValue, invalidGidRange, unknownGermplasmPrefix } from '../../../support/constants/test-data';
import { exerciseSearchByOptions, prepareGermplasmManager } from '../../../util/test-utils';

async function firstGermplasmValue(page: Page, columnName: string) {
  const headers = (await page.locator('table thead th').allTextContents()).map(header => header.trim().toUpperCase());
  const columnIndex = headers.indexOf(columnName.toUpperCase());
  expect(columnIndex, `The ${columnName} column should be visible.`).toBeGreaterThanOrEqual(0);

  const rows = page.locator('table tbody tr').filter({
    has: page.locator('[data-test^="gidLink-"]')
  });
  for (const row of await rows.all()) {
    const value = (await row.locator('td').nth(columnIndex).innerText()).trim();
    const gid = (await row.locator('[data-test^="gidLink-"]').innerText()).trim();
    if (value && value !== '-' && gid) {
      return { gid, value };
    }
  }

  throw new Error(`No germplasm row has a value for ${columnName}.`);
}

async function verifyOptionalTextFilter(
  page: Page,
  manager: GermplasmManagerPage,
  filterName: string,
  columnName: string,
  inputName: string
) {
  await manager.filters.reset();
  const { gid, value } = await firstGermplasmValue(page, columnName);
  await manager.filters.add(filterName);
  await manager.filters.matchText(filterName, value, inputName);
  await expect(manager.gidLink(gid)).toBeVisible();

  await manager.filters.reset();
  await manager.filters.add(filterName);
  await manager.filters.matchText(filterName, `${unknownGermplasmPrefix}${Date.now()}`, inputName);
  await expect(manager.filters.noRecords).toBeVisible();

  await manager.filters.reset();
  await expect(manager.gidLink(gid)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await prepareGermplasmManager(page);
  await expect(new GermplasmManagerPage(page).gidLink(testGid)).toBeVisible();
});

test('Name: an exact known name finds the configured germplasm and reset restores results', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const initialCount = await manager.totalCount.innerText();
  await manager.filters.exactMatch('Name', testName);
  await expect(manager.filters.button('Name')).toContainText(testName);
  await expect(manager.gidLink(testGid)).toBeVisible();
  await manager.filters.reset();
  await expect(manager.filters.button('Name')).toHaveText('Name :: All');
  await expect(manager.totalCount).toHaveText(initialCount);
});

test('Name: an unknown exact name returns no results and reset recovers', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  await manager.filters.exactMatch('Name', `${unknownGermplasmPrefix}${Date.now()}`);
  await expect(manager.filters.noRecords).toBeVisible();
  await manager.filters.reset();
  await expect(manager.gidLink(testGid)).toBeVisible();
});

test('GID: a known numeric ID returns its germplasm', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  await manager.filters.gid(testGid);
  await expect(manager.totalCount).toHaveText('1');
  await expect(manager.row(testGid)).toContainText(testName);
});

test('GID: an unknown numeric ID returns no results and reset recovers', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  await manager.filters.gid(testUnknownGid);
  await expect(manager.filters.noRecords).toBeVisible();
  await manager.filters.reset();
  await expect(manager.gidLink(testGid)).toBeVisible();
});

test('GID: nonnumeric input cannot be applied', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  await manager.filters.fillGid(nonNumericValue);
  await expect(manager.filters.applyButton).toBeDisabled();
});

test('GID: multiple existing IDs return only their records', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const other = await manager.otherGermplasm(testGid);
  await manager.filters.gid(`${testGid},${other.gid}`);
  await expect(manager.totalCount).toHaveText('2');
  await expect(manager.gidLink(testGid)).toBeVisible();
  await expect(manager.gidLink(other.gid)).toBeVisible();
});

test('GID: multiple absent IDs return no records', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  await manager.filters.gid(`${testUnknownGid},${testUnknownGid2}`);
  await expect(manager.filters.noRecords).toBeVisible();
  await manager.filters.reset();
  await expect(manager.gidLink(testGid)).toBeVisible();
});

test('GID: mixed existing and absent IDs return only matching records', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const other = await manager.otherGermplasm(testGid);
  await manager.filters.gid(`${testGid},${other.gid},${testUnknownGid},${testUnknownGid2}`);
  await expect(manager.totalCount).toHaveText('2');
  await expect(manager.gidLink(testGid)).toBeVisible();
  await expect(manager.gidLink(other.gid)).toBeVisible();
});

test('GID: a nonnumeric item among numeric IDs cannot be applied', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  await manager.filters.fillGid(`${testGid},${nonNumericValue}`);
  await expect(manager.filters.applyButton).toBeDisabled();
});

test('GID Range: equal bounds find the configured germplasm', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  await manager.filters.add('GID Range');
  await manager.filters.fillGidRange(testGid, testGid);
  await manager.filters.applyButton.click();
  await expect(manager.totalCount).toHaveText('1');
  await expect(manager.row(testGid)).toContainText(testName);
});

test('GID Range: a lower To value cannot be applied', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  await manager.filters.add('GID Range');
  await manager.filters.fillGidRange(invalidGidRange.from, invalidGidRange.to);
  await expect(manager.filters.applyButton).toBeDisabled();
});

test.describe('Search by identity text filters', () => {
  test.describe.configure({ timeout: 180_000 });

  test('Identifier: Germplasm UUID finds a matching record and rejects an unknown value', async ({ page }) => {
    const manager = new GermplasmManagerPage(page);
    await verifyOptionalTextFilter(page, manager, 'Germplasm UUID', 'GERMPLASM UUID', 'Match Text');
  });
});

test('Search by: every optional filter can be opened and reset', async ({ page }) => {
  test.setTimeout(300_000);
  const manager = new GermplasmManagerPage(page);
  await exerciseSearchByOptions(page, manager.filters);
});
