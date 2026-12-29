import { expect, test } from '../../support/authenticated-test';
import { CropSettingsPage } from '../../pages/crop-settings-page';
import { OntologyPage } from '../../pages/ontology-page';
import { prepareGermplasmManager } from '../../util/test-utils';

test.beforeEach(async ({ page }) => {
  test.setTimeout(90_000);
  await prepareGermplasmManager(page);
});

test('VALID-ADMIN-TC001: Create Location dialog keeps Create disabled while required fields are empty', async ({ page }) => {
  await new CropSettingsPage(page).open();
  await page.locator('button:visible').filter({ hasText: /^\s*New\s*$/ }).click();
  const dialog = page.locator('[role="dialog"]:visible');
  await expect(dialog.locator('button').filter({ hasText: /^\s*Create\s*$/ })).toBeDisabled();
  await expect(dialog.locator('button').filter({ hasText: /^\s*Cancel\s*$/ })).toBeEnabled();
});

test('VALID-ADMIN-TC002: Create Variable dialog keeps Create disabled while required fields are empty', async ({ page }) => {
  await new OntologyPage(page).open();
  await page.locator('button:visible').filter({ hasText: /New Variable/ }).click();
  const dialog = page.locator('[role="dialog"]:visible');
  await expect(dialog.locator('button').filter({ hasText: /^\s*Create\s*$/ })).toBeDisabled();
  await expect(dialog.locator('button').filter({ hasText: /^\s*Discard\s*$/ })).toBeEnabled();
});

