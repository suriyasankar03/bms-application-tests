import { expect, test } from '../../../support/authenticated-test';
import { InventoryPage } from '../../../pages/inventory-page';
import { openActionsMenu, prepareGermplasmManager } from '../../../util/test-utils';

const selectOne = 'Please select at least one lot.';
const selectTwo = 'Please select at least two lots.';

const noSelectionNotifications = [
  { tc: 'TC001', action: 'Update lots', message: selectOne },
  { tc: 'TC002', action: 'Merge lots', message: selectTwo },
  { tc: 'TC003', action: 'Split lots', message: selectOne },
  { tc: 'TC004', action: 'Close lots', message: selectOne },
  { tc: 'TC005', action: 'Withdraw inventory', message: selectOne },
  { tc: 'TC006', action: 'Deposit inventory', message: selectOne }
];

test.beforeEach(async ({ page }) => {
  await prepareGermplasmManager(page);
  const inventory = new InventoryPage(page);
  await inventory.open();
  await expect(inventory.lotRows.first()).toBeVisible();
});

async function chooseAction(page: import('@playwright/test').Page, action: string) {
  const menu = await openActionsMenu(page);
  await menu.getByText(action, { exact: true }).click();
}

for (const { tc, action, message } of noSelectionNotifications) {
  test(`NOTIFY-INV-${tc}: "${action}" with no lot selected shows "${message}"`, async ({ page }) => {
    await chooseAction(page, action);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
  });
}

test('NOTIFY-INV-TC007: Merge lots with a single lot selected shows the minimum-two notification', async ({ page }) => {
  const inventory = new InventoryPage(page);
  await inventory.lotRows.locator('[data-test="lotCheckbox"]').first().check({ force: true });
  await chooseAction(page, 'Merge lots');
  await expect(page.getByText(selectTwo, { exact: true })).toBeVisible();
});

test('NOTIFY-INV-TC008: Close lots with one lot selected opens the confirmation instead of the notification', async ({ page }) => {
  const inventory = new InventoryPage(page);
  await inventory.lotRows.locator('[data-test="lotCheckbox"]').first().check({ force: true });
  await chooseAction(page, 'Close lots');
  await expect(page.getByText(/Close lots confirmation/)).toBeVisible();
  await expect(page.getByText(selectOne, { exact: true })).toHaveCount(0);
});
