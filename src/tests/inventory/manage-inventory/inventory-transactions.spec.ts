import type { Page } from '@playwright/test';
import { expect, test } from '../../../support/authenticated-test';
import { InventoryPage } from '../../../pages/inventory-page';
import {
  chooseAction,
  deselectAll,
  exercisePageSizes,
  openActionsMenu,
  prepareGermplasmManager,
  removeOptionalFilter,
  searchByOptionNames,
  selectAllCheckbox,
  selectedCount,
  toggleFilterTable
} from '../../../util/test-utils';

const transactionActions = [
  'Confirm Transactions',
  'Export Transactions',
  'Import Transaction Updates',
  'Cancel Pending Transactions'
];

const transactionColumns = [
  'Lot ID', 'GID', 'Designation', 'Stock ID', 'Transaction ID', 'Username',
  'Creation Date', 'Transaction Type', 'Transaction Status', 'Units', 'Amount', 'Notes'
];

test.beforeEach(async ({ page }) => {
  await prepareGermplasmManager(page);
  const inventory = new InventoryPage(page);
  await inventory.open();
  await expect(inventory.lotRows.first()).toBeVisible();
  await page.getByText('View Transactions', { exact: true }).first().click();
  await expect(rows(page).first()).toBeVisible();
});

function rows(page: Page) {
  return page.locator('table tbody tr:has(input[type="checkbox"])');
}

function rowCheckboxes(page: Page) {
  return rows(page).locator('input[type="checkbox"]');
}

test('TC073: Filter table can be collapsed and expanded', async ({ page }) => {
  const section = page.locator('#collapseSearchFilter');
  await expect(section).toBeVisible();
  await toggleFilterTable(page);
  await expect(section).toBeHidden();
  await toggleFilterTable(page);
  await expect(section).toBeVisible();
});

test('TC074: default filters are Lot status, Lot ID, Transaction ID, Transaction Type and Transaction Status', async ({ page }) => {
  const inventory = new InventoryPage(page);
  await expect(inventory.filters.button('Lot status')).toContainText('ACTIVE', { ignoreCase: true });
  for (const label of ['Lot ID', 'Transaction ID', 'Transaction Type', 'Transaction Status']) {
    await expect(inventory.filters.button(label), label).toBeVisible();
  }
});

test('TC075: every Search by option can be added and appears as a filter', async ({ page }) => {
  test.setTimeout(300_000);
  const inventory = new InventoryPage(page);
  const options = await searchByOptionNames(page);
  expect(options).not.toHaveLength(0);
  for (const option of options) {
    await inventory.filters.add(option);
    await expect(inventory.filters.button(option), `${option} filter should be added`).toBeVisible();
  }
});

test('TC076: Reset all filters restores the default filters', async ({ page }) => {
  const inventory = new InventoryPage(page);
  const [option] = await searchByOptionNames(page);
  await inventory.filters.add(option);
  await inventory.filters.reset();
  await expect(inventory.filters.button('Lot ID')).toHaveText('Lot ID :: All');
  await expect(inventory.filters.button('Lot status')).toContainText('ACTIVE', { ignoreCase: true });
});

test('TC077: an added filter can be removed with its cross icon while defaults stay', async ({ page }) => {
  const inventory = new InventoryPage(page);
  const [option] = await searchByOptionNames(page);
  await inventory.filters.add(option);
  await expect(inventory.filters.button(option)).toBeVisible();
  await removeOptionalFilter(inventory.filters, option);
  await expect(inventory.filters.button(option)).toHaveCount(0);
  await expect(inventory.filters.button('Lot ID')).toBeVisible();
});

test('TC078: records per page defaults and changing it changes the rows displayed', async ({ page }) => {
  await exercisePageSizes(page, () => rows(page));
});

test('TC079: Select all selects every record', async ({ page }) => {
  await selectAllCheckbox(page).check();
  await expect(selectAllCheckbox(page)).toBeChecked();
  await expect(selectedCount(page)).not.toHaveText('0');
});

test('TC080: selecting single and multiple records updates the selected count', async ({ page }) => {
  const boxes = rowCheckboxes(page);
  expect(await boxes.count(), 'At least two transactions are required.').toBeGreaterThan(1);
  await boxes.nth(0).check();
  await expect(selectedCount(page)).toHaveText('1');
  await boxes.nth(1).check();
  await expect(selectedCount(page)).toHaveText('2');
});

test('TC081: Deselect all clears the selection', async ({ page }) => {
  const boxes = rowCheckboxes(page);
  await boxes.nth(0).check();
  await boxes.nth(1).check();
  await deselectAll(page);
  await expect(selectedCount(page)).toHaveText('0');
  await expect(boxes.nth(0)).not.toBeChecked();
});

test('TC082: Actions lists every transaction workflow', async ({ page }) => {
  const menu = await openActionsMenu(page);
  for (const action of transactionActions) {
    await expect(menu.getByText(action, { exact: true }), action).toBeVisible();
  }
});

test('TC083: Confirm Transactions is available for selected transactions', async ({ page }) => {
  await rowCheckboxes(page).first().check();
  await chooseAction(page, 'Confirm Transactions');
  await expect(page.locator('.modal-content, .toast, .alert').first()).toBeVisible();
});

test('TC084: Export Transactions triggers a file download', async ({ page }) => {
  const download = page.waitForEvent('download');
  await chooseAction(page, 'Export Transactions');
  expect((await download).suggestedFilename()).toMatch(/\.(xlsx?|csv)$/i);
});

test('TC085: Import Transaction Updates opens the import dialog with a file upload', async ({ page }) => {
  await chooseAction(page, 'Import Transaction Updates');
  const modal = page.locator('.modal-content').first();
  await expect(modal).toBeVisible();
  await expect(modal.locator('input[type="file"]')).toHaveCount(1);
});

test('TC086: Cancel Pending Transactions is available for selected transactions', async ({ page }) => {
  await rowCheckboxes(page).first().check();
  await chooseAction(page, 'Cancel Pending Transactions');
  await expect(page.locator('.modal-content, .toast, .alert').first()).toBeVisible();
});

test('TC087: Columns menu lists every transaction column and toggles table headers', async ({ page }) => {
  await page.getByRole('button', { name: /^Columns?$/ }).first().click();
  const menu = page.locator('.dropdown-menu.show');
  for (const column of transactionColumns) {
    await expect(menu.getByText(column, { exact: true }).first(), column).toBeVisible();
  }

  const option = menu.getByText('Notes', { exact: true }).first();
  const header = page.locator('table thead th').filter({ hasText: 'Notes' });
  const before = await header.count();
  await option.click();
  await expect.poll(() => header.count()).not.toBe(before);
});
