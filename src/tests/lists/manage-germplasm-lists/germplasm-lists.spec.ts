import { expect, test } from '../../../support/authenticated-test';
import { GermplasmListsPage } from '../../../pages/germplasm-lists-page';
import { exerciseSearchByOptions, prepareGermplasmManager } from '../../../util/test-utils';
import { unknownListPrefix } from '../../../support/constants/test-data';
import { addSearchFilter } from '../../../util/utils';

test.beforeEach(async ({ page }) => {
  await prepareGermplasmManager(page);
  const lists = new GermplasmListsPage(page);
  await lists.open();
  await expect(lists.filters.button('List Name')).toBeVisible();
});

test('TC147: List Name: an exact existing name returns its list', async ({ page }) => {
  const lists = new GermplasmListsPage(page);
  await expect(lists.firstListLink).toBeVisible();
  const name = (await lists.firstListLink.innerText()).trim();
  expect(name).not.toBe('');
  await lists.filters.exactMatch('List Name', name);
  await expect(lists.listRow(name)).toBeVisible();
  await expect(lists.filters.button('List Name')).toContainText(name);
});

test('TC148: List Name: an unknown exact name returns no records and reset recovers', async ({ page }) => {
  const lists = new GermplasmListsPage(page);
  await expect(lists.firstListLink).toBeVisible();
  const name = (await lists.firstListLink.innerText()).trim();
  await lists.filters.exactMatch('List Name', `${unknownListPrefix}${Date.now()}`);
  await expect(lists.filters.noRecords).toBeVisible();
  await lists.filters.reset();
  await expect(lists.listRow(name)).toBeVisible();
});

test('TC149: List Name: Starts with, Ends with and Contains match an existing list', async ({ page }) => {
  const lists = new GermplasmListsPage(page);
  const name = (await lists.firstListLink.innerText()).trim();
  expect(name).not.toBe('');

  const matchTypes = ['Starts with', 'Ends with', 'Contains'] as const;
  for (const matchType of matchTypes) {
    const midpoint = Math.floor(name.length / 2);
    const value = matchType === 'Starts with'
      ? name.slice(0, Math.max(1, midpoint))
      : matchType === 'Ends with'
        ? name.slice(midpoint)
        : name.slice(0, Math.min(4, name.length));
    await lists.filters.match('List Name', matchType, value);
    await expect(lists.listRow(name)).toBeVisible();
    await lists.filters.reset();
  }
});

test('TC150: Parent Folder: apply a known folder value and reset', async ({ page }) => {
  const lists = new GermplasmListsPage(page);
  const name = (await lists.firstListLink.innerText()).trim();
  const parentFolder = await lists.listColumnValue(name, 'Parent Folder');
  expect(parentFolder, 'The first list must have a parent folder.').not.toBe('');

  await addSearchFilter(page, 'Parent Folder');
  await lists.filters.button('Parent Folder').click();
  await page.getByRole('textbox', { name: 'Contains Text' }).fill(parentFolder);
  await lists.filters.applyButton.click();
  await expect(lists.filters.button('Parent Folder')).toContainText(parentFolder);

  await lists.filters.reset();
  await expect(lists.listRow(name)).toBeVisible();
});

test('TC151: Browse: no selection prevents confirmation and cancel returns to the list', async ({ page }) => {
  const lists = new GermplasmListsPage(page);
  await lists.browse();
  await expect(lists.browseDialog).toBeVisible();
  await expect(lists.browseConfirm).toBeDisabled();
  await lists.cancelBrowse();
  await expect(lists.browseDialog).toBeHidden();
  await expect(lists.filters.button('List Name')).toBeVisible();
});

test('TC152: Browse: opens and validates each available germplasm list', async ({ page }, testInfo) => {
  const lists = new GermplasmListsPage(page);
  await lists.browse();
  await lists.expandBrowseFolders();

  const count = await lists.browseListRows.count();
  test.setTimeout(120_000 + count * 60_000);
  if (count === 0) {
    testInfo.annotations.push({ type: 'info', description: 'No germplasm lists found in the accessible folders.' });
    await lists.cancelBrowse();
    return;
  }

  const found: { name: string; entries: string }[] = [];
  for (let index = 0; index < count; index++) {
    const name = (await lists.browseListName(index).innerText()).trim();
    const entries = (await lists.browseListEntryCount(index).innerText()).trim();
    expect(name).not.toBe('');
    expect(entries).toMatch(/^\d+$/);
    found.push({ name, entries });
  }

  const openedIds = new Set<string>();
  for (let index = 0; index < found.length; index++) {
    if (index > 0) {
      await lists.browse();
      await lists.expandBrowseFolders();
    }
    await expect(lists.browseListName(index)).toHaveText(found[index].name);
    await expect(lists.browseListEntryCount(index)).toHaveText(found[index].entries);
    await lists.selectBrowseList(index);
    await expect(lists.browseConfirm).toBeEnabled();
    await lists.confirmBrowse();
    await expect(lists.browseDialog).toBeHidden();
    await expect.poll(() => {
      const current = lists.activeListId;
      return current && !openedIds.has(current) ? current : null;
    }).not.toBeNull();
    const id = lists.activeListId;
    if (!id) throw new Error('Opened list has no listId in the URL.');
    openedIds.add(id);
    await expect(lists.activeListTab).toContainText(found[index].name);
    await expect(lists.entryCount).toHaveText(found[index].entries);
    if (Number(found[index].entries) > 0) {
      await expect(lists.entryGidHeader).toBeVisible();
      await expect(lists.entryDesignationHeader).toBeVisible();
      await expect(lists.firstEntryGid).toHaveText(/^\d+$/);
    } else {
      await expect(lists.emptyEntries).toBeVisible();
    }
  }
});

test('TC153: Search by: every optional filter can be opened and reset', async ({ page }) => {
  test.setTimeout(300_000);
  const lists = new GermplasmListsPage(page);
  const options = (await page.getByRole('combobox', { name: 'Search by' }).locator('option').allTextContents())
    .map(option => option.trim());
  expect(options).toEqual(expect.arrayContaining([
    'Parent Folder',
    'Description',
    'List Owner',
    'List Type',
    'Locked',
    'Number Of Entries Range',
    'Notes',
    'List Date'
  ]));
  await exerciseSearchByOptions(page, lists.filters);
});
