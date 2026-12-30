import { expect, test } from '../../../support/authenticated-test';
import { InventoryPage } from '../../../pages/inventory-page';
import { invalidValue, unknownGids } from '../../../support/constants/test-data';
import { containsOnlyValues, distinctNumericValues, exerciseSearchByOptions, prepareGermplasmManager } from '../../../util/test-utils';

test.beforeEach(async ({ page }) => {
  await prepareGermplasmManager(page);
  const inventory = new InventoryPage(page);
  await inventory.open();
  await expect(inventory.lotRows.first()).toBeVisible();
});

for (const field of ['Lot ID', 'GID'] as const) {
  test(`TC057: Inventory ${field}: comma-separated known, absent and mixed values`, async ({ page }) => {
    const inventory = new InventoryPage(page);
    const values = field === 'Lot ID' ? inventory.lotIds : inventory.gids;
    const known = await distinctNumericValues(values, 2);
    const [unknownFirst, unknownSecond] = unknownGids(2, known);
    expect(known, `Two distinct active inventory ${field} values are required on the first page.`).toHaveLength(2);
    if (field === 'GID') await inventory.filters.add(field);

    await inventory.filters.commaSeparated(field, `${known[0]},${known[1]}`);
    await expect.poll(() => containsOnlyValues(values, known)).toBe(true);

    await inventory.filters.commaSeparated(field, `${unknownFirst},${unknownSecond}`);
    await expect(inventory.filters.noRecords).toBeVisible();

    await inventory.filters.commaSeparated(field, `${known[0]},${known[1]},${unknownFirst},${unknownSecond}`);
    await expect.poll(() => containsOnlyValues(values, known)).toBe(true);

    await inventory.filters.fillCommaSeparated(field, `${known[0]},${invalidValue}`);
    await expect(inventory.filters.applyButton).toBeDisabled();
    await inventory.filters.reset();
    await expect(inventory.lotRows.first()).toBeVisible();
  });
}

test('TC058: Search by: every optional filter can be opened and reset', async ({ page }) => {
  test.setTimeout(300_000);
  const inventory = new InventoryPage(page);
  await exerciseSearchByOptions(page, inventory.filters);
});

