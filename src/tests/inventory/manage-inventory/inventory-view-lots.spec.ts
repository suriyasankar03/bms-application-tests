import { expect, test } from '../../../support/authenticated-test';
import { InventoryPage } from '../../../pages/inventory-page';
import { unknownGids } from '../../../support/constants/test-data';
import {
  distinctNumericValues,
  openActionsMenu,
  pageSizeSelect,
  prepareGermplasmManager,
  removeOptionalFilter,
  searchByOptionNames,
  selectAllCheckbox,
  selectedCount,
  toggleFilterTable
} from '../../../util/test-utils';

const inventoryActions = [
  'Import lots',
  'Import lot updates',
  'Import update balance',
  'Create lots',
  'Update lots',
  'Merge lots',
  'Split lots',
  'Close lots',
  'Export data and labels',
  'Withdraw inventory',
  'Deposit inventory',
  'Import deposits',
  'Update balance'
];

test.beforeEach(async ({ page }) => {
  await prepareGermplasmManager(page);
  const inventory = new InventoryPage(page);
  await inventory.open();
  await expect(inventory.lotRows.first()).toBeVisible();
});

function rowCheckboxes(inventory: InventoryPage) {
  return inventory.lotRows.locator('[data-test="lotCheckbox"]');
}

test('TC001: default filters are Status ACTIVE and Lot ID without a value', async ({ page }) => {
  const inventory = new InventoryPage(page);
  await expect(inventory.filters.button('Status')).toContainText('ACTIVE');
  await expect(inventory.filters.button('Lot ID')).toHaveText('Lot ID :: All');
});

test('TC002: each Status option can be applied and returns a table or an empty result', async ({ page }) => {
  const inventory = new InventoryPage(page);
  await inventory.filters.button('Status').click();
  const options = page.getByRole('radio');
  const labels = (await options.evaluateAll(nodes =>
    nodes.map(node => (node as HTMLInputElement).labels?.[0]?.textContent?.trim() ?? '')
  )).filter(Boolean);
  expect(labels.length, 'Status filter should expose more than one option.').toBeGreaterThan(1);
  await page.keyboard.press('Escape');

  for (const label of labels) {
    await inventory.filters.button('Status').click();
    await page.getByRole('radio', { name: label, exact: true }).check();
    await inventory.filters.applyButton.click();
    await expect(inventory.filters.button('Status')).toContainText(label, { ignoreCase: true });
    await expect(inventory.lotRows.first().or(inventory.filters.noRecords)).toBeVisible();
  }
});

test('TC003: Filter table can be collapsed and expanded', async ({ page }) => {
  const section = page.locator('#collapseSearchFilter');
  await expect(section).toBeVisible();
  await toggleFilterTable(page);
  await expect(section).toBeHidden();
  await toggleFilterTable(page);
  await expect(section).toBeVisible();
});

test('TC004: every Search by option can be added and appears as a filter', async ({ page }) => {
  test.setTimeout(300_000);
  const inventory = new InventoryPage(page);
  const options = await searchByOptionNames(page);
  expect(options).not.toHaveLength(0);

  for (const option of options) {
    await inventory.filters.add(option);
    await expect(inventory.filters.button(option), `${option} filter should be added`).toBeVisible();
  }
});

test('TC004 (negative): a nonnumeric Lot ID cannot be applied and an unknown Lot ID returns no records', async ({ page }) => {
  const inventory = new InventoryPage(page);
  const known = await distinctNumericValues(inventory.lotIds, 1);
  await inventory.filters.fillCommaSeparated('Lot ID', 'abc');
  await expect(inventory.filters.applyButton).toBeDisabled();
  await page.keyboard.press('Escape');

  await inventory.filters.commaSeparated('Lot ID', unknownGids(1, known)[0]);
  await expect(inventory.filters.noRecords).toBeVisible();
  await inventory.filters.reset();
  await expect(inventory.lotRows.first()).toBeVisible();
});

test('TC005: Reset all filters clears every applied value and restores defaults', async ({ page }) => {
  const inventory = new InventoryPage(page);
  const [lotId] = await distinctNumericValues(inventory.lotIds, 1);
  await inventory.filters.add('GID');
  await inventory.filters.commaSeparated('Lot ID', lotId);
  await expect(inventory.filters.button('Lot ID')).toContainText(lotId);

  await inventory.filters.reset();
  await expect(inventory.filters.button('Lot ID')).toHaveText('Lot ID :: All');
  await expect(inventory.filters.button('Status')).toContainText('ACTIVE');
  await expect(inventory.filters.button('GID')).toHaveText('GID :: All');
});

test('TC006: an added filter can be removed with its cross icon while defaults stay', async ({ page }) => {
  const inventory = new InventoryPage(page);
  await inventory.filters.add('GID');
  const optional = inventory.filters.button('GID');
  await expect(optional).toBeVisible();
  await removeOptionalFilter(inventory.filters, 'GID');
  await expect(optional).toHaveCount(0);
  await expect(inventory.filters.button('Lot ID')).toBeVisible();
  await expect(inventory.filters.button('Status')).toBeVisible();

  // Default filters must not offer a remove icon.
  await expect(inventory.filters.button('Lot ID').locator('.fa-times-circle')).toHaveCount(0);
  await expect(inventory.filters.button('Status').locator('.fa-times-circle')).toHaveCount(0);
});

test('TC007: records per page defaults and changing it changes the rows displayed', async ({ page }) => {
  const inventory = new InventoryPage(page);
  const pageSize = pageSizeSelect(page);
  await expect(pageSize).toHaveValue('20');
  const initialRows = await inventory.lotRows.count();
  expect(initialRows).toBeLessThanOrEqual(20);

  const sizes = (await pageSize.locator('option').allTextContents()).map(value => Number(value.trim()));
  for (const size of sizes.filter(value => value > 0 && value !== 20)) {
    await pageSize.selectOption({ label: String(size) });
    await expect.poll(() => inventory.lotRows.count()).toBeLessThanOrEqual(size);
    await expect(inventory.lotRows.first()).toBeVisible();
  }
});

test('TC008: Select all selects every record and the count matches the total', async ({ page }) => {
  const inventory = new InventoryPage(page);
  const total = (await page.locator('[jhitranslate="common.total"] + span, .total-count').first().innerText()
    .catch(() => '')).trim();
  await selectAllCheckbox(page).check();
  await expect(selectAllCheckbox(page)).toBeChecked();
  if (total) {
    await expect(selectedCount(page)).toHaveText(total);
  } else {
    await expect(selectedCount(page)).not.toHaveText('0');
  }
  await expect(inventory.lotRows.first()).toBeVisible();
});

test('TC009: selecting single and multiple records updates the selected count', async ({ page }) => {
  const inventory = new InventoryPage(page);
  const boxes = rowCheckboxes(inventory);
  expect(await boxes.count(), 'At least two lots are required.').toBeGreaterThan(1);

  await boxes.nth(0).check();
  await expect(selectedCount(page)).toHaveText('1');
  await boxes.nth(1).check();
  await expect(selectedCount(page)).toHaveText('2');
  await boxes.nth(1).uncheck();
  await expect(selectedCount(page)).toHaveText('1');
});

test('TC010: Deselect all clears the selection', async ({ page }) => {
  const inventory = new InventoryPage(page);
  const boxes = rowCheckboxes(inventory);
  await boxes.nth(0).check();
  await boxes.nth(1).check();
  await expect(selectedCount(page)).toHaveText('2');

  await page.getByText(/Deselect all/i).first().click();
  await expect(selectedCount(page)).toHaveText('0');
  await expect(boxes.nth(0)).not.toBeChecked();
  await expect(boxes.nth(1)).not.toBeChecked();
});

test('TC011: Actions lists every specified inventory workflow', async ({ page }) => {
  const menu = await openActionsMenu(page);
  for (const action of inventoryActions) {
    await expect(menu.getByRole('button', { name: action, exact: true }), action).toBeVisible();
  }
});
