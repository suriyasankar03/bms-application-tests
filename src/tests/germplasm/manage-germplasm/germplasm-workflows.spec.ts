import { readFile } from 'node:fs/promises';
import { type Page, type Response } from '@playwright/test';
import { GermplasmManagerPage } from '../../../pages/germplasm-manager-page';
import { GermplasmActionsPage } from '../../../pages/germplasm-actions-page';
import { expect, test } from '../../../support/authenticated-test';
import {
  exerciseTextMatchModes,
  openActionsMenu,
  pageSizeSelect,
  prepareGermplasmManager,
  removeOptionalFilter,
  selectAllCheckbox,
  toggleFilterTable
} from '../../../util/test-utils';
import { addSearchFilter } from '../../../util/utils';

test.describe.configure({ mode: 'parallel' });
test.use({ viewport: { width: 1600, height: 1000 } });

type SearchRecord = {
  gid: number | string;
  names: string;
  germplasmUUID?: string;
  locationName?: string;
  methodName?: string;
  lotCount?: number;
};

const initialRecords = new WeakMap<Page, SearchRecord[]>();

function isSearchRecord(value: unknown): value is SearchRecord {
  return !!value && typeof value === 'object' &&
    'gid' in value && (typeof value.gid === 'number' || typeof value.gid === 'string') &&
    'names' in value && typeof value.names === 'string';
}

function waitForSearch(page: Page, predicate: (url: URL) => boolean = () => true) {
  return page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname.endsWith('/germplasm/search') &&
      response.request().method() === 'GET' && predicate(url);
  });
}

async function searchRecords(response: Response) {
  expect(response.ok(), `Germplasm search returned HTTP ${response.status()}`).toBe(true);
  const body: unknown = await response.json();
  if (!Array.isArray(body) || !body.every(isSearchRecord)) {
    throw new Error('Germplasm search did not return records with GID and preferred name.');
  }
  return body;
}

async function expectTableMatches(page: Page, records: SearchRecord[]) {
  const gids = page.locator('table tbody [data-test^="gidLink-"]');
  await expect(gids).toHaveCount(records.length);
  await expect.poll(async () => (await gids.allTextContents()).map(gid => gid.trim()))
    .toEqual(records.map(record => String(record.gid)));
}

test.beforeEach(async ({ page }) => {
  test.setTimeout(120_000);
  const search = waitForSearch(page).then(response => searchRecords(response));
  void search.catch(() => {});
  await prepareGermplasmManager(page);
  initialRecords.set(page, await search);
});

test('TC001 TC008: an empty List Builder disables Actions and can be shown and hidden', async ({ page }) => {
  await page.getByRole('button', { name: /Show list builder/ }).click();
  const builderSelectAll = page.locator('#list-builder-select-all');
  await expect(builderSelectAll).toBeVisible();
  const builderHeader = builderSelectAll.locator('xpath=../..');
  await expect(builderHeader.getByRole('button', { name: 'Actions', exact: true })).toBeDisabled();
  await expect(builderHeader).toContainText(/Total Entries:\s*0/);

  await page.getByRole('button', { name: /Hide list builder/ }).click();
  await expect(builderSelectAll).toBeHidden();
  await expect(page.getByRole('button', { name: /Show list builder/ })).toBeVisible();
});

async function prepareBuilder(page: Page) {
  const records = initialRecords.get(page);
  if (!records || records.length < 2) {
    throw new Error('Two Germplasm search records are required for List Builder.');
  }
  const gids = records.slice(0, 2).map(record => String(record.gid));
  expect(new Set(gids).size).toBe(2);
  const manager = new GermplasmManagerPage(page);
  await page.getByRole('button', { name: /Show list builder/ }).click();
  for (const gid of gids) {
    await manager.row(gid).getByRole('checkbox').check();
  }

  const builder = page.locator('jhi-list-builder');
  const builderRows = builder.locator('tbody tr');
  const total = builder.locator('[jhitranslate="global.total.entries"] .badge');
  const actions = builder.getByRole('button', { name: 'Actions', exact: true });
  const dragSelected = async () => {
    const source = await manager.gidLink(gids[0]).boundingBox();
    const target = await page.locator('#listBuilderDrop').boundingBox();
    if (!source || !target) {
      throw new Error('List Builder drag source or drop target is not visible.');
    }
    await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
    await page.mouse.down();
    await page.mouse.move(source.x + source.width / 2 + 15, source.y + source.height / 2, { steps: 5 });
    await page.mouse.move(target.x + target.width / 2, target.y + Math.min(target.height / 2, 80), { steps: 30 });
    await page.mouse.up();
  };
  return { builder, builderRows, total, actions, dragSelected, gids };
}

test('TC002 TC003 TC004 TC005 TC006: build, select, deduplicate and remove transient entries', async ({ page }) => {
  const { builder, builderRows, total, actions, dragSelected, gids } = await prepareBuilder(page);
  await dragSelected();
  await expect(total).toHaveText('2');
  await expect(actions).toBeEnabled();
  await expect(builderRows).toHaveCount(2);
  await actions.click();
  for (const label of [
    'Remove selected entries from list',
    'Remove duplicated entries from list',
    'Reorder selected entries'
  ]) {
    await expect(builder.getByRole('button', { name: label, exact: true })).toBeVisible();
  }
  await actions.click();

  await page.locator('#list-builder-select-all').check();
  await expect(builder.locator('[jhitranslate="global.selected"] + span')).toHaveText('2');
  await expect(builderRows.first().getByRole('checkbox')).toHaveCount(0);
  await page.locator('#list-builder-select-all').uncheck();

  await dragSelected();
  await expect(total).toHaveText('4');
  await actions.click();
  await builder.getByRole('button', { name: 'Remove duplicated entries from list' }).click();
  await page.getByRole('dialog').filter({ hasText: 'remove duplicated items' })
    .getByRole('button', { name: /Confirm/ }).click();
  await expect(total).toHaveText('2');
  await expect(builderRows).toHaveCount(2);
  await expect.poll(async () => (await builderRows.locator('td:nth-child(3)').allTextContents())
    .map(value => value.trim()).sort()).toEqual([...gids].sort());

  const originalOrder = (await builderRows.locator('td:nth-child(3)').allTextContents()).map(value => value.trim());
  await builderRows.first().getByRole('checkbox').check();
  await actions.click();
  await builder.getByRole('button', { name: 'Remove selected entries from list' }).click();
  const confirmation = page.getByRole('dialog').filter({ hasText: /remove.*selected/i });
  await confirmation.getByRole('button', { name: /Confirm/ }).click();
  await expect(total).toHaveText('1');
  await expect(builderRows).toHaveCount(1);
  await expect(builderRows.first().locator('td').nth(2)).toHaveText(originalOrder[1]);
});

test('TC007: reordering selected entries preserves both records at each position', async ({ page }) => {
  const { builder, builderRows, total, actions, dragSelected } = await prepareBuilder(page);
  await dragSelected();
  await expect(total).toHaveText('2');
  const originalOrder = (await builderRows.locator('td:nth-child(3)').allTextContents()).map(value => value.trim());
  expect(originalOrder).toHaveLength(2);
  const reorder = async (rowIndex: number, option: string, position?: string) => {
    for (const checkbox of await builderRows.getByRole('checkbox').all()) {
      if (await checkbox.isChecked()) {
        await checkbox.uncheck();
      }
    }
    await builderRows.nth(rowIndex).getByRole('checkbox').check();
    await actions.click();
    await builder.getByRole('button', { name: 'Reorder selected entries' }).click();
    const dialog = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Reorder entries' }) });
    await dialog.getByLabel(option).check();
    if (position) {
      await dialog.locator('#fixedPositionNumber').fill(position);
    }
    await dialog.getByRole('button', { name: /Reorder/ }).click();
    await expect(dialog).toBeHidden();
  };
  const expectOrder = async (expected: string[]) => {
    await expect(total).toHaveText('2');
    await expect.poll(async () => (await builderRows.locator('td:nth-child(3)').allTextContents())
      .map(value => value.trim())).toEqual(expected);
  };
  await reorder(0, 'At the end of the list');
  await expectOrder([originalOrder[1], originalOrder[0]]);
  await reorder(1, 'At the beginning of the list');
  await expectOrder(originalOrder);
  await reorder(0, 'Select a specific position:', '2');
  await expectOrder([originalOrder[1], originalOrder[0]]);
});

test('TC009 TC011 TC012: default filters remain after collapse and optional-filter removal', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const section = page.locator('#collapseSearchFilter');
  await expect(manager.filters.button('Name')).toHaveText('Name :: All');
  await expect(manager.filters.button('GID')).toHaveText('GID :: All');
  await toggleFilterTable(page);
  await expect(section).toBeHidden();
  await toggleFilterTable(page);
  await expect(section).toBeVisible();

  await addSearchFilter(page, 'Germplasm UUID');
  const optional = manager.filters.button('Germplasm UUID');
  await expect(optional).toBeVisible();
  await removeOptionalFilter(manager.filters, 'Germplasm UUID');
  await expect(optional).toHaveCount(0);
  await expect(manager.filters.button('Name')).toHaveText('Name :: All');
  await expect(manager.filters.button('GID')).toHaveText('GID :: All');
});

test('TC014: Name filters match API names using every supported text mode', async ({ page }) => {
  const record = initialRecords.get(page)?.find(item => item.names.length > 1);
  test.skip(!record, 'The current Germplasm API page has no searchable NAMES value.');
  if (!record) return;
  const manager = new GermplasmManagerPage(page);
  await exerciseTextMatchModes(
    async (matchType, value) => {
      const response = waitForSearch(page);
      await manager.filters.button('Name').click();
      await page.getByRole('radio', { name: matchType }).check();
      await page.getByRole('textbox', { name: 'Search Text' }).fill(value);
      await manager.filters.applyButton.click();
      if (matchType === 'Ends with' || matchType === 'Contains') {
        const warning = page.getByRole('dialog').filter({
          has: page.getByRole('heading', { name: 'Warning', exact: true })
        });
        await expect(warning).toBeVisible();
        await warning.getByRole('button', { name: /Confirm/ }).click();
      }
      const records = await searchRecords(await response);
      expect(records.map(item => String(item.gid))).toContain(String(record.gid));
    },
    record.names,
    manager.gidLink(String(record.gid))
  );
  await manager.filters.reset();
  await expect(manager.gidLink(String(record.gid))).toBeVisible();
});

test('TC014: names containing API-observed punctuation can be searched exactly', async ({ page }) => {
  const record = initialRecords.get(page)?.find(item => /[^A-Za-z0-9 ]/.test(item.names));
  test.skip(!record, 'The current Germplasm API page has no NAMES value containing punctuation.');
  if (!record) return;
  const manager = new GermplasmManagerPage(page);
  await manager.filters.exactMatch('Name', record.names);
  await expect(manager.gidLink(String(record.gid))).toBeVisible();
  await expect(manager.row(String(record.gid))).toContainText(record.names);
});

test('TC013 TC019: combined API-backed filters survive Browse All and reset', async ({ page }) => {
  const record = initialRecords.get(page)?.find(item => typeof item.germplasmUUID === 'string' && item.germplasmUUID);
  if (!record?.germplasmUUID) {
    throw new Error('A Germplasm record with a UUID is required.');
  }
  const manager = new GermplasmManagerPage(page);
  const initialTotal = await manager.totalCount.innerText();
  await manager.filters.gid(String(record.gid));
  await expect(manager.totalCount).toHaveText('1');
  await addSearchFilter(page, 'Germplasm UUID');
  await manager.filters.matchText('Germplasm UUID', record.germplasmUUID, 'Match Text');
  await expect(manager.gidLink(String(record.gid))).toBeVisible();
  await expect(manager.totalCount).toHaveText('1');

  const browseSearch = waitForSearch(page, url => url.searchParams.get('isBrowseAllResults') === 'true');
  await page.locator('#check-browse-all-results').check();
  const warning = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Warning' }) });
  await warning.getByRole('button', { name: /Confirm/ }).click();
  const records = await searchRecords(await browseSearch);
  expect(records.map(item => String(item.gid))).toEqual([String(record.gid)]);
  await expectTableMatches(page, records);
  await expect(manager.filters.button('GID')).toContainText(String(record.gid));
  await expect(manager.filters.button('Germplasm UUID')).toContainText(record.germplasmUUID);

  await manager.filters.reset();
  await expect(manager.filters.button('GID')).toHaveText('GID :: All');
  await expect(manager.filters.button('Germplasm UUID')).toHaveText('Germplasm UUID :: All');
  await expect(manager.totalCount).toHaveText(initialTotal);
});

test('TC015 TC016 TC017: default size, page navigation and page size map to search responses', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const pageSize = pageSizeSelect(page);
  await expect(pageSize).toHaveValue('20');
  const initialPage = initialRecords.get(page);
  if (!initialPage) {
    throw new Error('The initial Germplasm search response was not captured.');
  }
  await expectTableMatches(page, initialPage);
  const total = Number((await manager.totalCount.innerText()).replace(/,/g, ''));
  expect(total, 'Pagination requires more than one page of Germplasm results.').toBeGreaterThan(20);
  await expect(page.locator('table tbody [data-test^="gidLink-"]')).toHaveCount(20);

  const nextSearch = waitForSearch(page, url => url.searchParams.get('page') === '1');
  await page.locator('ngb-pagination').first().getByRole('link', { name: 'Next', exact: true }).click();
  await expectTableMatches(page, await searchRecords(await nextSearch));
  await expect(page.locator('ngb-pagination').first().locator('[aria-current="page"]')).toHaveText('2');

  const firstSearch = waitForSearch(page, url => url.searchParams.get('page') === '0');
  await page.locator('ngb-pagination').first().getByRole('link', { name: '1', exact: true }).click();
  await expectTableMatches(page, await searchRecords(await firstSearch));

  const footer = page.getByRole('navigation').filter({
    has: page.getByRole('link', { name: 'Next', exact: true })
  }).last();
  const footerNextSearch = waitForSearch(page, url => url.searchParams.get('page') === '1');
  await footer.getByRole('link', { name: 'Next', exact: true }).click();
  await expectTableMatches(page, await searchRecords(await footerNextSearch));
  const footerPreviousSearch = waitForSearch(page, url => url.searchParams.get('page') === '0');
  await footer.getByRole('link', { name: 'Previous', exact: true }).click();
  await expectTableMatches(page, await searchRecords(await footerPreviousSearch));

  const newSize = (await pageSize.locator('option').allTextContents()).map(value => value.trim())
    .find(value => Number(value) > 20);
  if (!newSize) {
    throw new Error('No larger Germplasm page size is available.');
  }
  const sizeSearch = waitForSearch(page, url => url.searchParams.get('size') === newSize);
  await pageSize.selectOption({ label: newSize });
  const results = await searchRecords(await sizeSearch);
  expect(results.length).toBe(Math.min(Number(newSize), total));
  await expectTableMatches(page, results);
});

test('TC018: select all pages selects the total and remains selected on another page', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const total = (await manager.totalCount.innerText()).trim();
  expect(Number(total.replace(/,/g, ''))).toBeGreaterThan(20);
  await selectAllCheckbox(page).check();
  await expect(manager.selectedCount).toHaveText(total);
  const currentPage = page.locator('table tbody tr').filter({ has: page.locator('[data-test^="gidLink-"]') });
  await expect(currentPage.first().getByRole('checkbox')).toHaveCount(0);

  const nextSearch = waitForSearch(page, url => url.searchParams.get('page') === '1');
  await page.locator('ngb-pagination').first().getByRole('link', { name: 'Next', exact: true }).click();
  await expectTableMatches(page, await searchRecords(await nextSearch));
  await expect(manager.selectedCount).toHaveText(total);
  await expect(selectAllCheckbox(page)).toBeChecked();
  await expect(currentPage.first().getByRole('checkbox')).toHaveCount(0);
});

test('TC020: Actions exposes all specified Germplasm workflows', async ({ page }) => {
  await page.getByRole('button', { name: 'Actions', exact: true }).first().click();
  const menu = page.locator('.dropdown-menu.show');
  for (const action of [
    'Create new list',
    'Add to existing list',
    'Import germplasm',
    'Import germplasm updates',
    'Delete selected germplasm records',
    'Merge germplasm',
    'Export data and labels',
    'Group',
    'Ungroup',
    'Code germplasm',
    'Create inventory lots'
  ]) {
    await expect(menu.getByRole('button', { name: action, exact: true })).toBeVisible();
  }
});

test('TC026: merge dialog exposes target and transfer options without merging', async ({ page }) => {
  const records = initialRecords.get(page);
  if (!records || records.length < 2 || String(records[0].gid) === String(records[1].gid)) {
    throw new Error('Two distinct Germplasm records are required to inspect the merge dialog.');
  }
  const manager = new GermplasmManagerPage(page);
  for (const record of records.slice(0, 2)) {
    await manager.row(String(record.gid)).getByRole('checkbox').check();
  }
  await manager.openAction('Merge germplasm');
  const dialog = page.getByRole('dialog').filter({ hasText: 'Merge Germplasm' });
  await expect(dialog).toContainText('select the target germplasm record');
  for (const id of ['transferPassportData', 'transferAttributesData', 'transferNameTypesData', 'transferFiles']) {
    await expect(dialog.locator(`input[id="${id}"]`)).toBeVisible();
  }
  await dialog.getByRole('button', { name: /Cancel/ }).click();
  await expect(dialog).toBeHidden();
});

test('TC030: coding dialog exposes coding levels and naming methods without applying codes', async ({ page }) => {
  const record = initialRecords.get(page)?.[0];
  if (!record) {
    throw new Error('A Germplasm record is required to inspect the coding dialog.');
  }
  const manager = new GermplasmManagerPage(page);
  await manager.row(String(record.gid)).getByRole('checkbox').check();
  await manager.openAction('Code germplasm');
  const dialog = page.getByRole('dialog').filter({ hasText: 'Specify Codes' });
  for (const id of ['code1', 'code2', 'code3', 'automaticNaming', 'manualNaming']) {
    await expect(dialog.locator(`input[id="${id}"]`)).toBeAttached();
  }
  await dialog.getByRole('button', { name: /Cancel/ }).click();
  await expect(dialog).toBeHidden();
});

test('TC031: inventory lot dialog exposes deposit and transaction controls without saving', async ({ page }) => {
  const record = initialRecords.get(page)?.[0];
  if (!record) {
    throw new Error('A Germplasm record is required to inspect the inventory lot dialog.');
  }
  const manager = new GermplasmManagerPage(page);
  await manager.row(String(record.gid)).getByRole('checkbox').check();
  await manager.openAction('Create inventory lots');
  const dialog = page.getByRole('dialog').filter({ hasText: 'Create Lots' });
  await expect(dialog.locator('#stockIdPrefix')).toBeVisible();
  await expect(dialog.locator('#dropdownUnits')).toBeAttached();
  await expect(dialog.locator('#depositAvailable')).toBeAttached();
  await expect(dialog.locator('#isConfirmDeposit')).toBeAttached();
  await expect(dialog).toContainText('Confirm transactions on saving');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(dialog).toBeHidden();
});

test('TC021: list metadata and name-length validation are exposed without saving', async ({ page }) => {
  const record = initialRecords.get(page)?.[0];
  if (!record) {
    throw new Error('The initial Germplasm search did not return a record.');
  }
  const manager = new GermplasmManagerPage(page);
  await manager.row(String(record.gid)).getByRole('checkbox').check();
  await manager.openAction('Create new list');
  const dialog = page.getByRole('dialog').filter({
    has: page.getByRole('heading', { name: 'Save list' })
  });
  await dialog.getByText('Program Lists', { exact: true }).click();
  const save = dialog.getByRole('button', { name: /Save/ });
  const name = dialog.getByRole('textbox', { name: 'List name' });
  const description = dialog.getByRole('textbox', { name: 'Description' });
  await expect(name).toHaveValue('');
  await expect(description).toHaveValue('');
  await expect(save).toBeDisabled();
  await description.fill('Metadata without a list name');
  await expect(save).toBeDisabled();
  await name.fill('x'.repeat(50));
  await expect(save).toBeEnabled();
  await name.fill('x'.repeat(51));
  await expect(save, 'The 51-character boundary is observed as submittable; do not save it.').toBeEnabled();
});

test('TC023 TC024: Import Germplasm and Import Germplasm Updates open separate flows', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const actions = new GermplasmActionsPage(page);

  await manager.openAction('Import germplasm');
  const importDialog = actions.importDialog('Import germplasm');
  await expect(importDialog).toBeVisible();
  await expect(importDialog.getByRole('link', { name: 'here', exact: true }).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(importDialog).toBeHidden();

  await manager.openAction('Import germplasm updates');
  const updatesDialog = actions.importDialog('Import germplasm updates');
  await expect(updatesDialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(updatesDialog).toBeHidden();
});

for (const flow of ['Import germplasm', 'Import germplasm updates'] as const) {
  test(`TC023 TC024: ${flow} provides an Excel template and requires a file`, async ({ page }) => {
    const manager = new GermplasmManagerPage(page);
    const actions = new GermplasmActionsPage(page);
    await manager.openAction(flow);
    const dialog = actions.importDialog(flow);
    await expect(dialog).toBeVisible();
    const file = dialog.locator('input[type="file"]');
    await expect(file).toHaveAttribute('accept', '.xlsx');
    expect(await file.evaluate((input: HTMLInputElement) => input.files?.length)).toBe(0);

    const download = await actions.downloadTemplate(flow);
    expect(download.suggestedFilename()).toMatch(/\.xlsx$/i);
    const path = await download.path();
    if (!path) {
      throw new Error(`${flow} did not provide a readable Excel template.`);
    }
    const template = await readFile(path);
    expect(template.length).toBeGreaterThan(4);
    expect(template.subarray(0, 4)).toEqual(Buffer.from([0x50, 0x4b, 0x03, 0x04]));

    if (flow === 'Import germplasm') {
      await dialog.getByRole('button', { name: 'Next', exact: true }).click();
      await expect(dialog).toBeVisible();
      expect(await file.evaluate((input: HTMLInputElement) => input.files?.length)).toBe(0);
    } else {
      await expect(dialog.getByRole('button', { name: /Import/ })).toBeDisabled();
    }
    await dialog.getByRole('button', { name: /Cancel/ }).click();
    await expect(dialog).toBeHidden();
  });
}

test('TC027: export selected API Germplasm as CSV with the selected GID field', async ({ page }) => {
  const record = initialRecords.get(page)?.[0];
  if (!record) {
    throw new Error('The initial Germplasm Search API response had no records to export.');
  }
  const manager = new GermplasmManagerPage(page);
  const gid = String(record.gid);
  await manager.selectGid(gid, record.names);
  const actions = new GermplasmActionsPage(page);
  await manager.openAction('Export data and labels');
  await actions.selectGidExport();
  const download = await actions.exportDownload();
  expect(download.suggestedFilename()).toMatch(/\.csv$/i);
  const path = await download.path();
  if (!path) {
    throw new Error('The CSV export did not produce a readable download file.');
  }
  const csv = await readFile(path, 'utf8');
  const [header, ...rows] = csv.trim().split(/\r?\n/);
  expect(header).toContain('GID');
  expect(rows).toHaveLength(1);
  expect(rows[0]).toContain(gid);
});

test('TC032 TC039: column chooser matches visible columns and filters by name', async ({ page }) => {
  const headers = (await page.locator('table thead').first().getByRole('columnheader').allTextContents())
    .map(header => header.trim()).filter(Boolean);
  await page.locator('#columnMenu').click();
  const menu = page.locator('.column-menu.show');
  for (const header of headers) {
    await expect(menu.getByRole('checkbox', { name: header, exact: true })).toBeChecked();
  }

  const firstHeader = headers[0];
  expect(firstHeader, 'At least one named column is required.').toBeTruthy();
  await menu.getByPlaceholder('Search').pressSequentially(firstHeader);
  const visibleLabels = menu.locator('.columns-container label:visible');
  await expect(menu.getByRole('checkbox', { name: firstHeader, exact: true })).toBeVisible();
  await expect.poll(async () => (await visibleLabels.allTextContents())
    .map(label => label.trim())
    .filter(label => !label.toUpperCase().includes(firstHeader.toUpperCase())))
    .toEqual([]);
});

test('TC033: enabling the UUID column displays the API UUID and can be reverted', async ({ page }) => {
  const record = initialRecords.get(page)?.find(item => typeof item.germplasmUUID === 'string' && item.germplasmUUID);
  if (!record?.germplasmUUID) {
    throw new Error('A Germplasm search record with a UUID is required.');
  }

  const menuButton = page.locator('#columnMenu');
  const openMenu = async () => {
    await menuButton.click();
    return page.locator('.column-menu.show');
  };
  const menu = await openMenu();
  const uuidCheckbox = menu.getByRole('checkbox', { name: 'GERMPLASM UUID', exact: true });
  const wasChecked = await uuidCheckbox.isChecked();
  if (!wasChecked) {
    await uuidCheckbox.check();
    await menu.getByRole('button', { name: 'Apply', exact: true }).click();
  } else {
    await menuButton.click();
  }
  try {
    const uuidHeader = page.locator('table thead').first().getByRole('columnheader', { name: /GERMPLASM UUID/ });
    await expect(uuidHeader).toBeVisible();
    const headers = (await page.locator('table thead').first().getByRole('columnheader').allTextContents())
      .map(header => header.trim().toUpperCase());
    const columnIndex = headers.findIndex(header => header.includes('GERMPLASM UUID'));
    expect(columnIndex).toBeGreaterThanOrEqual(0);
    await expect(
      new GermplasmManagerPage(page).row(String(record.gid)).locator('td').nth(columnIndex)
    ).toContainText(record.germplasmUUID);
  } finally {
    if (!wasChecked) {
      const currentMenu = await openMenu();
      await currentMenu.getByRole('checkbox', { name: 'GERMPLASM UUID', exact: true }).uncheck();
      await currentMenu.getByRole('button', { name: 'Apply', exact: true }).click();
    }
  }
});

test('TC034 TC035: GID opens details for the selected API record', async ({ page }) => {
  const record = initialRecords.get(page)?.[0];
  if (!record) {
    throw new Error('The initial Germplasm search did not return a record.');
  }
  const manager = new GermplasmManagerPage(page);
  await expect(manager.row(String(record.gid))).toContainText(record.names);
  const detailsResponse = page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname.endsWith(`/germplasm/${encodeURIComponent(String(record.gid))}`) &&
      response.request().method() === 'GET';
  });
  await manager.gidLink(String(record.gid)).click();
  const dialog = page.getByRole('dialog').filter({
    has: page.getByRole('heading', { name: /Germplasm Details:/ })
  });
  await expect(dialog).toBeVisible();
  const response = await detailsResponse;
  expect(response.ok(), `Germplasm details returned HTTP ${response.status()}`).toBe(true);
  const details: unknown = await response.json();
  if (!details || typeof details !== 'object' ||
    !('gid' in details) || (typeof details.gid !== 'number' && typeof details.gid !== 'string') ||
    !('germplasmUUID' in details) || typeof details.germplasmUUID !== 'string' ||
    !('preferredName' in details) || typeof details.preferredName !== 'string') {
    throw new Error('Germplasm details response did not contain GID, UUID and preferred name.');
  }
  expect(String(details.gid)).toBe(String(record.gid));
  expect(details.germplasmUUID).not.toBe('');
  expect(details.preferredName).not.toBe('');
  if (record.germplasmUUID) {
    expect(details.germplasmUUID).toBe(record.germplasmUUID);
  }
  await expect(dialog).toContainText('BASIC DETAILS');
  await expect(dialog).toContainText(String(details.gid));
  await expect(dialog).toContainText(details.germplasmUUID);
  await expect(dialog).toContainText(details.preferredName);
});

test('TC034: Name link opens details for the API-selected record', async ({ page }) => {
  const record = initialRecords.get(page)?.find(item => typeof item.germplasmUUID === 'string' && item.germplasmUUID);
  if (!record?.germplasmUUID) {
    throw new Error('A Germplasm search record with a UUID is required.');
  }
  const manager = new GermplasmManagerPage(page);
  const row = manager.row(String(record.gid));
  const nameHeaders = (await page.locator('table thead').first().getByRole('columnheader').allTextContents())
    .map(header => header.trim().toUpperCase());
  const nameIndex = nameHeaders.findIndex(header => header.startsWith('NAMES'));
  expect(nameIndex).toBeGreaterThanOrEqual(0);
  const nameCell = row.locator('td:visible').nth(nameIndex);
  await expect(nameCell).toContainText(record.names);
  const nameLink = nameCell.locator('a:visible').first();
  await expect(nameLink).toBeVisible();
  await nameLink.click();
  const details = page.getByRole('dialog').filter({
    has: page.getByRole('heading', { name: /Germplasm Details:/ })
  });
  await expect(details).toBeVisible();
  await expect(details).toContainText(String(record.gid));
  await expect(details).toContainText(record.names);
});

test('TC035: UUID link opens details for the API-selected record', async ({ page }) => {
  const record = initialRecords.get(page)?.find(item => typeof item.germplasmUUID === 'string' && item.germplasmUUID);
  if (!record?.germplasmUUID) {
    throw new Error('A Germplasm search record with a UUID is required.');
  }
  const manager = new GermplasmManagerPage(page);
  const details = page.getByRole('dialog').filter({
    has: page.getByRole('heading', { name: /Germplasm Details:/ })
  });
  const columnMenu = page.locator('#columnMenu');
  await columnMenu.click();
  const menu = page.locator('.column-menu.show');
  const uuidCheckbox = menu.getByRole('checkbox', { name: 'GERMPLASM UUID', exact: true });
  const wasChecked = await uuidCheckbox.isChecked();
  if (!wasChecked) {
    await uuidCheckbox.check();
    await menu.getByRole('button', { name: 'Apply', exact: true }).click();
  } else {
    await columnMenu.click();
  }
  try {
    const headers = (await page.locator('table thead').first().getByRole('columnheader').allTextContents())
      .map(header => header.trim().toUpperCase());
    const uuidIndex = headers.findIndex(header => header.includes('GERMPLASM UUID'));
    expect(uuidIndex).toBeGreaterThanOrEqual(0);
    const uuidCell = manager.row(String(record.gid)).locator('td:visible').nth(uuidIndex);
    await expect(uuidCell).toContainText(record.germplasmUUID);
    const uuidLink = uuidCell.locator('a:visible').first();
    await expect(uuidLink).toBeVisible();
    await uuidLink.click();
    await expect(details).toBeVisible();
    await expect(details).toContainText(String(record.gid));
    await expect(details).toContainText(record.names);
  } finally {
    if (!wasChecked) {
      await page.keyboard.press('Escape');
      await columnMenu.click();
      const currentMenu = page.locator('.column-menu.show');
      await currentMenu.getByRole('checkbox', { name: 'GERMPLASM UUID', exact: true }).uncheck();
      await currentMenu.getByRole('button', { name: 'Apply', exact: true }).click();
    }
  }
});

test('TC036: Lots opens inventory details for the API-selected Germplasm', async ({ page }) => {
  const record = initialRecords.get(page)?.find(item => typeof item.lotCount === 'number' && item.lotCount > 0);
  if (!record) {
    throw new Error('A Germplasm record with at least one inventory lot is required.');
  }
  const manager = new GermplasmManagerPage(page);
  const headers = (await page.locator('table thead').first().getByRole('columnheader').allTextContents())
    .map(header => header.trim());
  const lotsIndex = headers.indexOf('LOTS');
  expect(lotsIndex, 'The Lots column should be visible.').toBeGreaterThanOrEqual(0);
  const lotsLink = manager.row(String(record.gid)).locator('td:visible').nth(lotsIndex).locator('a');
  await expect(lotsLink).toHaveText(String(record.lotCount));
  await lotsLink.click();
  const dialog = page.getByRole('dialog').filter({
    has: page.getByRole('heading', { name: /Inventory details for/ })
  });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading')).toContainText(String(record.gid));
  await expect(dialog.getByRole('heading')).toContainText(record.names);
});

for (const detail of [
  { id: 'TC037', property: 'locationName', route: 'location', heading: 'Breeding Location' },
  { id: 'TC038', property: 'methodName', route: 'breeding-method', heading: 'Breeding Method' }
] as const) {
  test(`${detail.id}: linked ${detail.heading} details match the API record`, async ({ page }) => {
    const record = initialRecords.get(page)?.find(item => typeof item[detail.property] === 'string' && item[detail.property]);
    const value = record?.[detail.property];
    if (!record || !value) {
      throw new Error(`A record with ${detail.property} is required.`);
    }
    const manager = new GermplasmManagerPage(page);
    const row = manager.row(String(record.gid));
    const link = row.locator(`a[href*="popup:${detail.route}/"]`);
    await expect(link).toHaveText(value);
    await link.click();
    const dialog = page.getByRole('dialog').filter({
      has: page.getByRole('heading', { name: detail.heading, exact: true })
    });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('textbox').first()).toHaveValue(value);
  });
}
