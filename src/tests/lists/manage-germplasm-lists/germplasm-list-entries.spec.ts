import { expect, test } from '../../../support/authenticated-test';
import { GermplasmListsPage } from '../../../pages/germplasm-lists-page';
import { GermplasmListEntriesPage } from '../../../pages/germplasm-list-entries-page';
import { missingValuePrefix, nonNumericValue, unknownGids } from '../../../support/constants/test-data';
import { containsOnlyValues, distinctNumericValues, exerciseTextMatchModes, prepareGermplasmManager } from '../../../util/test-utils';

test.beforeEach(async ({ page }) => {
  test.setTimeout(90_000);
  await prepareGermplasmManager(page);
  const lists = new GermplasmListsPage(page);
  await lists.open();
  await lists.openFirstSearchList(2);
});

test('TC100: Entry GID: multiple known, absent and mixed comma-separated values', async ({ page }) => {
  const lists = new GermplasmListsPage(page);
  const entries = new GermplasmListEntriesPage(lists);
  const originalCount = await lists.entryCount.innerText();
  const known = await distinctNumericValues(entries.gids, 2);
  const [unknownFirst, unknownSecond] = unknownGids(2, known);
  expect(known, 'Two distinct entry GIDs are required on the first list page.').toHaveLength(2);
  await entries.openFilter('GID');
  await entries.fillGid(`${known[0]},${known[1]}`);
  await entries.apply.click();
  await expect.poll(() => containsOnlyValues(entries.gids, known)).toBe(true);

  await entries.fillGid(`${unknownFirst},${unknownSecond}`);
  await entries.apply.click();
  await expect(lists.emptyEntries).toBeVisible();

  await entries.fillGid(`${known[0]},${known[1]},${unknownFirst},${unknownSecond}`);
  await entries.apply.click();
  await expect.poll(() => containsOnlyValues(entries.gids, known)).toBe(true);
  await entries.reset();
  await expect(lists.entryCount).toHaveText(originalCount);
});

test('TC101: Entry GID: match, absent ID, invalid input and reset', async ({ page }) => {
  const lists = new GermplasmListsPage(page);
  const entries = new GermplasmListEntriesPage(lists);
  const originalCount = await lists.entryCount.innerText();
  const gid = (await entries.gids.first().innerText()).trim();
  const unknown = unknownGids(1, [gid])[0];
  expect(gid).toMatch(/^\d+$/);
  await entries.openFilter('GID');
  await entries.fillGid(gid);
  await entries.apply.click();
  await expect.poll(async () => {
    const values = await entries.gids.allTextContents();
    return values.length > 0 && values.every(value => value.trim() === gid);
  }).toBe(true);
  await entries.fillGid(unknown);
  await entries.apply.click();
  await expect(lists.emptyEntries).toBeVisible();
  await entries.fillGid(`${gid},${nonNumericValue}`);
  await expect(entries.apply).toBeDisabled();
  await entries.reset();
  await expect(lists.entryCount).toHaveText(originalCount);
  await expect(entries.gids.first()).toHaveText(gid);
});

test('TC102: Entry number: matching and unknown text, then reset', async ({ page }) => {
  const lists = new GermplasmListsPage(page);
  const entries = new GermplasmListEntriesPage(lists);
  const originalCount = await lists.entryCount.innerText();
  const number = (await entries.entryNumbers.first().innerText()).trim();
  expect(number).not.toBe('');
  await entries.openFilter('ENTRY_NO');
  await entries.fillEntryNumber(number);
  await entries.apply.click();
  await expect.poll(async () => {
    const values = await entries.entryNumbers.allTextContents();
    return values.length > 0 && values.every(value => value.trim().includes(number));
  }).toBe(true);
  await entries.fillEntryNumber(`${missingValuePrefix}${Date.now()}`);
  await entries.apply.click();
  await expect(lists.emptyEntries).toBeVisible();
  await entries.reset();
  await expect(lists.entryCount).toHaveText(originalCount);
  await expect(entries.entryNumbers.first()).toHaveText(number);
});

test('TC103: Designation: exact match and unknown text, then reset', async ({ page }) => {
  const lists = new GermplasmListsPage(page);
  const entries = new GermplasmListEntriesPage(lists);
  const originalCount = await lists.entryCount.innerText();
  const designation = (await entries.designations.first().innerText()).trim();
  expect(designation).not.toBe('');
  await entries.openFilter('DESIGNATION');
  await entries.fillDesignation(designation);
  await entries.apply.click();
  await expect.poll(async () => {
    const values = await entries.designations.allTextContents();
    return values.length > 0 && values.every(value => value.trim() === designation);
  }).toBe(true);
  await entries.fillDesignation(`${missingValuePrefix}${Date.now()}`);
  await entries.apply.click();
  await expect(lists.emptyEntries).toBeVisible();
  await entries.reset();
  await expect(lists.entryCount).toHaveText(originalCount);
  await expect(entries.designations.first()).toHaveText(designation);
});

test('TC104: Designation: Starts with, Ends with and Contains match known values', async ({ page }) => {
  test.setTimeout(180_000);
  const lists = new GermplasmListsPage(page);
  const entries = new GermplasmListEntriesPage(lists);
  const designation = (await entries.designations.first().innerText()).trim();
  expect(designation).not.toBe('');
  await entries.openFilter('DESIGNATION');

  await exerciseTextMatchModes(
    async (matchType, value) => {
      await entries.openFilter('DESIGNATION');
      await entries.fillDesignation(value, matchType);
      await entries.apply.click();
    },
    designation,
    entries.designations.first()
  );
});
