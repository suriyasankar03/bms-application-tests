import { randomUUID } from 'node:crypto';
import { GermplasmListsPage } from '../../../pages/germplasm-lists-page';
import { GermplasmManagerPage } from '../../../pages/germplasm-manager-page';
import { environment } from '../../../support/constants/settings';
import { expect, test } from '../../../support/authenticated-test';

test('TC021 TC022: create an isolated Program list, add an API-selected entry, and delete it', async ({ page }, testInfo) => {
  test.skip(environment !== 'dev', 'Disposable list writes are restricted to the dev environment.');
  test.setTimeout(180_000);

  const searchResponsePromise = page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname.endsWith('/germplasm/search') &&
      response.request().method() === 'GET';
  });

  const manager = new GermplasmManagerPage(page);
  await manager.prepare();
  const searchResponse = await searchResponsePromise;
  expect(searchResponse.ok(), `Germplasm search returned HTTP ${searchResponse.status()}`).toBe(true);
  const body: unknown = await searchResponse.json();
  if (!Array.isArray(body) || body.length < 2) {
    throw new Error('At least two API-returned Germplasm records are required for the list write test.');
  }
  const records = body.map((value: unknown) => {
    if (!value || typeof value !== 'object' ||
      !('gid' in value) || (typeof value.gid !== 'number' && typeof value.gid !== 'string') ||
      !('names' in value) || typeof value.names !== 'string' || !value.names) {
      throw new Error('Germplasm search returned a record without a GID and NAMES value.');
    }
    return { gid: String(value.gid), name: value.names };
  });
  if (records[0].gid === records[1].gid) {
    throw new Error('The Germplasm search response did not contain two distinct GIDs.');
  }

  const listName = `E2E-${randomUUID()}`;
  const description = `Created by Playwright ${randomUUID()}`;
  const lists = new GermplasmListsPage(page);
  let creationAttempted = false;
  try {
    await manager.selectGid(records[0].gid, records[0].name);
    creationAttempted = true;
    await manager.createList(listName, description);

    await manager.filters.reset();
    await manager.selectGid(records[1].gid, records[1].name);
    await manager.addToList(listName);

    await lists.open();
    await lists.filters.exactMatch('List Name', listName);
    await expect(lists.listRow(listName)).toHaveCount(1);
    expect(await lists.listColumnValue(listName, 'Parent Folder')).toBe('Program lists');
    expect(await lists.listColumnValue(listName, 'Description')).toBe(description);
    await lists.openList(listName);
    await expect(lists.entriesTable.locator('tbody tr')).toHaveCount(2);
    await expect(lists.entry(records[0].name, records[0].gid)).toHaveCount(1);
    await expect(lists.entry(records[1].name, records[1].gid)).toHaveCount(1);
  } finally {
    if (creationAttempted) {
      testInfo.setTimeout(testInfo.timeout + 120_000);
      if (await page.getByRole('heading', { name: 'Manage Germplasm Lists' }).isVisible()) {
        await page.getByRole('link', { name: 'Search', exact: true })
          .or(page.getByRole('tab', { name: 'Search', exact: true })).click();
      } else {
        await page.keyboard.press('Escape');
        await lists.open();
      }
      await lists.filters.exactMatch('List Name', listName);
      await expect(lists.listRow(listName).or(lists.filters.noRecords)).toBeVisible();
      const count = await lists.listRow(listName).count();
      if (count === 0) {
        await expect(lists.filters.noRecords).toBeVisible();
      } else {
        expect(count).toBe(1);
        expect(await lists.listColumnValue(listName, 'Description')).toBe(description);
        await lists.deleteList(listName);
      }
    }
  }
});

test.skip('TC023: import new Germplasm and verify disposable record cleanup', async () => {});
test.skip('TC024: import Germplasm updates and verify a disposable record', async () => {});
test.skip('TC025: delete a disposable Germplasm record and verify its absence', async () => {});
test.skip('TC028 TC029: group and ungroup disposable Germplasm records', async () => {});
