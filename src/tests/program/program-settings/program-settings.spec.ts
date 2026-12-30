import { expect, test } from '../../../support/authenticated-test';
import { ProgramSettingsPage } from '../../../pages/program-settings-page';
import { prepareGermplasmManager } from '../../../util/test-utils';

test.beforeEach(async ({ page }) => {
  test.setTimeout(90_000);
  await prepareGermplasmManager(page);
  await new ProgramSettingsPage(page).open();
});

test('TC166: Basic details tab is the default and shows current program info', async ({ page }) => {
  const settings = new ProgramSettingsPage(page);
  await expect(settings.crop).toBeVisible();
  await expect(settings.crop).not.toHaveValue('');
});

// Destructive: needs an isolated program fixture and explicit authorization.
test.fixme('TC167: Delete removes the program from the record and the programs API/UI', async ({ page }) => {
  const settings = new ProgramSettingsPage(page);
  await settings.deleteButton.click();
});

test('TC168: Members tab lists program members', async ({ page }) => {
  const settings = new ProgramSettingsPage(page);
  await settings.openMembers();
  await expect(settings.membersHeading).toBeVisible();
  await expect(settings.tableRows.first()).toBeVisible();
});

test('TC169: Show all available users lists available users', async ({ page }) => {
  const settings = new ProgramSettingsPage(page);
  await settings.openMembers();
  await settings.showAllUsersControl.click();
  await expect(settings.tableRows.first()).toBeVisible();
});

test('TC170: Locations tab shows favourite locations table', async ({ page }) => {
  const settings = new ProgramSettingsPage(page);
  await settings.openTab('Locations');
  await expect(settings.tableRows.first()).toBeVisible();
});

test('TC171: Breeding Methods tab shows methods table', async ({ page }) => {
  const settings = new ProgramSettingsPage(page);
  await settings.openTab('Breeding Methods');
  await expect(settings.tableRows.first()).toBeVisible();
});
