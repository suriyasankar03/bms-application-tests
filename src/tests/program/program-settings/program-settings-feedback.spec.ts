import { expect, test } from '../../../support/authenticated-test';
import { ProgramSettingsPage } from '../../../pages/program-settings-page';
import { prepareGermplasmManager } from '../../../util/test-utils';

// The popup appears after a new program is created; creating one is a write flow that needs
// an isolated environment and authorization, so these run only when the popup is shown.
test.beforeEach(async ({ page }) => {
  test.setTimeout(90_000);
  await prepareGermplasmManager(page);
  const settings = new ProgramSettingsPage(page);
  await settings.open({ autoHandleFeedback: false });
  const shown = await settings.feedbackDialog.waitFor({ state: 'visible', timeout: 10_000 }).then(() => true, () => false);
  test.skip(!shown, 'Feedback popup not shown; create a new program first to trigger it');
});

test('TC163: Feedback popup - submit with feedback', async ({ page }) => {
  const settings = new ProgramSettingsPage(page);
  await settings.feedbackText.fill('Automated test feedback');
  await settings.feedbackSubmit.click();
  await expect(settings.feedbackDialog).toBeHidden();
  await expect(settings.crop).toBeVisible();
});

test('TC164: Feedback popup - submit without feedback', async ({ page }) => {
  const settings = new ProgramSettingsPage(page);
  await settings.feedbackSubmit.click();
  await expect(settings.feedbackDialog).toBeHidden();
  await expect(settings.crop).toBeVisible();
});

test("TC165: Feedback popup - don't show again then submit", async ({ page }) => {
  const settings = new ProgramSettingsPage(page);
  await settings.feedbackDontShowAgain.check();
  await settings.feedbackSubmit.click();
  await expect(settings.feedbackDialog).toBeHidden();

  await settings.open({ autoHandleFeedback: false });
  await expect(settings.crop).toBeVisible();
  await expect(settings.feedbackDialog).toBeHidden();
});
