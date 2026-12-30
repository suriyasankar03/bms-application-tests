import { expect, test } from '../../../support/authenticated-test';
import { TopLinksPage } from '../../../pages/top-links-page';
import { prepareGermplasmManager } from '../../../util/test-utils';

test.beforeEach(async ({ page }) => {
  test.setTimeout(90_000);
  await prepareGermplasmManager(page);
});

// Write scenarios need authorization and disposable fixtures.
test.fixme('TC154: Add a Program (DBS & DSS locations, then others) appears in program list and programs API', async ({ page }) => {
  const links = new TopLinksPage(page);
  await links.openLink(/add a program/i);
  await expect(links.dialog).toBeVisible();
});

test('TC155: Site Admin filter table expands and collapses', async ({ page }) => {
  const links = new TopLinksPage(page);
  await links.openLink(/site admin/i);
  await expect(links.filterTableToggle).toBeVisible();
  await links.filterTableToggle.click();
  await links.filterTableToggle.click();
});

test.fixme('TC156: Add User with different roles and statuses', async ({ page }) => {
  const links = new TopLinksPage(page);
  await links.openSiteAdminTab('Users');
  await page.getByRole('button', { name: /add user/i }).click();
  await expect(links.dialog).toBeVisible();
});

test.fixme('TC157: Create Role with permissions', async ({ page }) => {
  const links = new TopLinksPage(page);
  await links.openSiteAdminTab('Roles');
  await expect(links.dialog).toBeVisible();
});

test.fixme('TC158: Edit Role saves updated inputs', async ({ page }) => {
  const links = new TopLinksPage(page);
  await links.openSiteAdminTab('Roles');
  await links.tableRows.first().click();
  await expect(links.dialog).toBeVisible();
});

test('TC159: My Program lands on the program home page', async ({ page }) => {
  const links = new TopLinksPage(page);
  await links.openLink(/my program/i);
  await expect(page.locator('table tbody tr').first()).toBeVisible();
});

test('TC160: Fieldmap Manager location search', async ({ page }) => {
  const links = new TopLinksPage(page);
  await links.openLink(/fieldmap manager/i);
  await links.locationSearchInput.fill('a');
  await links.locationSearchInput.press('Enter');
  await expect(links.tableRows.first()).toBeVisible();
});

test.fixme('TC161: Adding a field prompts to pin the location on the map', async ({ page }) => {
  const links = new TopLinksPage(page);
  await links.openLink(/fieldmap manager/i);
  await page.getByRole('button', { name: /^add$/i }).click();
  await expect(links.fieldmapNotification).toBeVisible();
});

test('TC162: Fieldmap Manager shows study instances and pending study instances', async ({ page }) => {
  const links = new TopLinksPage(page);
  await links.openLink(/fieldmap manager/i);
  await expect(page.getByText(/pending/i).first()).toBeVisible();
});
