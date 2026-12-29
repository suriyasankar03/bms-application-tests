import { expect, test } from '../../../support/authenticated-test';
import { GermplasmListsPage } from '../../../pages/germplasm-lists-page';
import { openActionsMenu, prepareGermplasmManager } from '../../../util/test-utils';

const selectOneEntry = 'Please select at least one entry.';

const noSelectionNotifications = [
  { tc: 'TC001', action: 'Reorder entries', message: selectOneEntry },
  { tc: 'TC002', action: 'Remove entries', message: selectOneEntry },
  { tc: 'TC003', action: 'Add entries to another list', message: selectOneEntry },
  { tc: 'TC004', action: 'Coefficient of parentage (Beta)', message: 'Please select at least 1 entry.' }
];

test.beforeEach(async ({ page }) => {
  test.setTimeout(90_000);
  await prepareGermplasmManager(page);
  const lists = new GermplasmListsPage(page);
  await lists.open();
  await lists.openFirstSearchList(2);
});

for (const { tc, action, message } of noSelectionNotifications) {
  test(`NOTIFY-LIST-${tc}: "${action}" with no list entry selected shows "${message}"`, async ({ page }) => {
    const menu = await openActionsMenu(page);
    await menu.getByText(action, { exact: true }).click();
    await expect(page.getByText(message, { exact: true })).toBeVisible();
  });
}
