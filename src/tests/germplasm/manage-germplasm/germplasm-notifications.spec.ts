import { expect, test } from '../../../support/authenticated-test';
import { openActionsMenu, prepareGermplasmManager, selectedCount } from '../../../util/test-utils';

const selectOne = 'Please select at least one germplasm.';
const mergeMinimum = 'At least 2 germplasm are selected to merge germplasm.';

const noSelectionNotifications = [
  { tc: 'TC001', action: 'Create new list', message: selectOne },
  { tc: 'TC002', action: 'Add to existing list', message: selectOne },
  { tc: 'TC003', action: 'Delete selected germplasm records', message: selectOne },
  { tc: 'TC004', action: 'Merge germplasm', message: mergeMinimum },
  { tc: 'TC005', action: 'Group', message: selectOne },
  { tc: 'TC006', action: 'Ungroup', message: selectOne },
  { tc: 'TC007', action: 'Code germplasm', message: selectOne },
  { tc: 'TC008', action: 'Create inventory lots', message: selectOne }
];

test.beforeEach(async ({ page }) => {
  await prepareGermplasmManager(page);
});

async function chooseAction(page: import('@playwright/test').Page, action: string) {
  const menu = await openActionsMenu(page);
  await menu.getByText(action, { exact: true }).click();
}

for (const { tc, action, message } of noSelectionNotifications) {
  test(`NOTIFY-GERM-${tc}: "${action}" with no germplasm selected shows "${message}"`, async ({ page }) => {
    await expect(selectedCount(page).first()).toHaveText(/^\s*0\s*$/);
    await chooseAction(page, action);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
  });
}

test('NOTIFY-GERM-TC009: Merge germplasm with a single germplasm selected shows the minimum-two notification', async ({ page }) => {
  await page.locator('table tbody tr input[type="checkbox"]').first().check({ force: true });
  await expect(selectedCount(page).first()).toHaveText(/^\s*1\s*$/);
  await chooseAction(page, 'Merge germplasm');
  await expect(page.getByText(mergeMinimum, { exact: true })).toBeVisible();
});

test('NOTIFY-GERM-TC010: Create new list with one germplasm selected opens Save list instead of the notification', async ({ page }) => {
  await page.locator('table tbody tr input[type="checkbox"]').first().check({ force: true });
  await chooseAction(page, 'Create new list');
  await expect(page.getByText('Save list', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(selectOne, { exact: true })).toHaveCount(0);
});
