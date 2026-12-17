import { expect, test } from '../../../support/authenticated-test';
import { SingleSiteAnalysisPage } from '../../../pages/single-site-analysis-page';
import { prepareGermplasmManager } from '../../../util/test-utils';
import { testAnalysisFolder, testAnalysisStudy } from '../../../support/constants/test-data';

test.beforeEach(async ({ page }) => {
  test.setTimeout(120_000);
  await prepareGermplasmManager(page);
  const analysis = new SingleSiteAnalysisPage(page);
  await analysis.open();
  await expect(analysis.browse).toBeVisible();
});

test('Single-site analysis: no study prevents continuing, browse can be cancelled', async ({ page }) => {
  const analysis = new SingleSiteAnalysisPage(page);
  await expect(analysis.continueButton).toBeDisabled();
  await analysis.browse.click();
  await expect(analysis.browser).toBeVisible();
  await analysis.cancelBrowse();
  await expect(analysis.browser).toBeHidden();
  await expect(analysis.continueButton).toBeDisabled();
});

test('Single-site analysis: choose a study, review options and return', async ({ page }) => {
  const analysis = new SingleSiteAnalysisPage(page);
  await analysis.selectStudy(testAnalysisFolder, testAnalysisStudy);
  await expect(analysis.browser).toBeHidden();
  await expect(analysis.selectedStudy).toContainText(testAnalysisStudy);
  await expect(analysis.continueButton).toBeEnabled();
  await analysis.continueButton.click();
  await expect(analysis.optionsHeading).toBeVisible();
  await expect(analysis.selectedStudy).toContainText(testAnalysisStudy);
  await expect(analysis.analysisName).not.toBeEmpty();
  await analysis.back();
  await expect(analysis.selectedStudy).toContainText(testAnalysisStudy);
  await expect(analysis.continueButton).toBeEnabled();
});
