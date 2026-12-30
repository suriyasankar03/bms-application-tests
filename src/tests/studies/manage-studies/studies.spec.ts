import { expect, test } from '../../../support/authenticated-test';
import { StudiesPage } from '../../../pages/studies-page';
import { exerciseSearchByOptions, prepareGermplasmManager } from '../../../util/test-utils';
import { unknownStudyPrefix } from '../../../support/constants/test-data';

test.beforeEach(async ({ page }) => {
  test.setTimeout(90_000);
  await prepareGermplasmManager(page);
  const studies = new StudiesPage(page);
  await studies.open();
  await expect(studies.firstStudyLink).toBeVisible();
});

test('TC172: Study Name: exact known and unknown names, then reset', async ({ page }) => {
  const studies = new StudiesPage(page);
  const name = (await studies.firstStudyLink.innerText()).trim();
  expect(name).not.toBe('');

  await studies.filters.exactMatch('Study Name', name);
  await expect(studies.studyLink(name)).toBeVisible();
  await expect.poll(async () => {
    const names = await studies.studyNames.allTextContents();
    return names.length > 0 && names.every(value => value.trim() === name);
  }).toBe(true);

  await studies.filters.exactMatch('Study Name', `${unknownStudyPrefix}${Date.now()}`);
  await expect(studies.filters.noRecords).toBeVisible();
  await studies.filters.reset();
  await expect(studies.studyLink(name)).toBeVisible();
});

test('TC173: With Means Data Only: apply and reset the checkbox filter', async ({ page }) => {
  const studies = new StudiesPage(page);
  const name = (await studies.firstStudyLink.innerText()).trim();
  await studies.applyMeansOnly();
  await expect(studies.filters.button('With Means Data Only')).toContainText('true');
  await studies.filters.reset();
  await expect(studies.filters.button('With Means Data Only')).toContainText('All');
  await expect(studies.studyLink(name)).toBeVisible();
});

test('TC174: Study browser: opening without a selection shows validation and cancel returns', async ({ page }) => {
  const studies = new StudiesPage(page);
  await studies.browse();
  await expect(studies.browseDialog).toBeVisible();
  await studies.openSelectedStudy();
  await expect(studies.noStudySelectedMessage).toBeVisible();
  await expect(studies.browseDialog).toBeVisible();
  await studies.cancelBrowse();
  await expect(studies.browseDialog).toBeHidden();
  await expect(studies.filters.button('Study Name')).toBeVisible();
});

test('TC175: Search by: every optional filter can be opened and reset', async ({ page }) => {
  test.setTimeout(300_000);
  const studies = new StudiesPage(page);
  await exerciseSearchByOptions(page, studies.filters);
});
