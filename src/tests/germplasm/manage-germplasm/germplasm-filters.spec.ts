import { type Page } from '@playwright/test';
import { expect, test } from '../../../support/authenticated-test';
import { GermplasmManagerPage } from '../../../pages/germplasm-manager-page';
import { nonNumericValue, unknownGermplasmPrefix, unknownGids } from '../../../support/constants/test-data';
import { exerciseSearchByOptions, prepareGermplasmManager, searchByOptionNames } from '../../../util/test-utils';

type GermplasmSearchRecord = {
  gid: string | number;
  names: string;
  germplasmUUID: string;
};

const searchRecordsByPage = new WeakMap<Page, GermplasmSearchRecord[]>();

async function waitForSearchRecords(page: Page) {
  const response = await page.waitForResponse(candidate =>
    new URL(candidate.url()).pathname.endsWith('/germplasm/search') &&
    candidate.request().method() === 'GET'
  );
  if (!response.ok()) {
    throw new Error(`The Germplasm Search API returned HTTP ${response.status()}.`);
  }
  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error('The Germplasm Search API response was not a result array.');
  }
  return payload.filter(isGermplasmSearchRecord);
}

async function waitForSearchSubmission(page: Page) {
  const response = await page.waitForResponse(candidate =>
    new URL(candidate.url()).pathname.endsWith('/germplasm/search') &&
    candidate.request().method() === 'POST'
  );
  return response.status();
}

function isGermplasmSearchRecord(value: unknown): value is GermplasmSearchRecord {
  return !!value && typeof value === 'object' &&
    'gid' in value && (typeof value.gid === 'string' || typeof value.gid === 'number') &&
    'names' in value && typeof value.names === 'string' && value.names.length > 0 &&
    'germplasmUUID' in value && typeof value.germplasmUUID === 'string';
}

async function firstGermplasm(page: Page) {
  const manager = new GermplasmManagerPage(page);
  const record = searchRecordsByPage.get(page)?.[0];
  if (!record) {
    throw new Error('The Germplasm Search API response did not contain a result record.');
  }
  const gid = String(record.gid);
  await expect(manager.gidLink(gid)).toBeVisible();
  await expect(manager.row(gid)).toContainText(record.names);
  return { gid, name: record.names };
}

function currentGids(page: Page) {
  return searchRecordsByPage.get(page)?.map(record => record.gid) ?? [];
}

const searchByTextValues = [
  { name: 'letters', value: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  { name: 'digits', value: '0123456789' },
  { name: 'special characters', value: `!@#$%^&*()_+-=[]{}|;:,.<>/?\`~\\'"` },
  { name: 'spaces', value: '   ' },
  { name: 'empty', value: '' }
];

async function verifyOptionalTextFilter(
  page: Page,
  manager: GermplasmManagerPage,
  filterName: string,
  value: string,
  inputName: string
) {
  await manager.filters.reset();
  const record = searchRecordsByPage.get(page)?.[0];
  if (!record) {
    throw new Error('The Germplasm Search API response did not contain a result record.');
  }
  const gid = String(record.gid);
  await manager.filters.add(filterName);
  await manager.filters.matchText(filterName, value, inputName);
  await expect(manager.gidLink(gid)).toBeVisible();

  await manager.filters.reset();
  await manager.filters.add(filterName);
  await manager.filters.matchText(filterName, `${unknownGermplasmPrefix}${Date.now()}`, inputName);
  await expect(manager.filters.noRecords).toBeVisible();

  await manager.filters.reset();
  await expect(manager.gidLink(gid)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  const searchResponsePromise = page.waitForResponse(response =>
    new URL(response.url()).pathname.endsWith('/germplasm/search') &&
    response.request().method() === 'GET'
  );
  await prepareGermplasmManager(page);
  const searchResponse = await searchResponsePromise;
  if (!searchResponse.ok()) {
    throw new Error(`The Germplasm Search API returned HTTP ${searchResponse.status()}.`);
  }
  const payload: unknown = await searchResponse.json();
  if (!Array.isArray(payload)) {
    throw new Error('The Germplasm Search API response was not a result array.');
  }
  const records = payload.filter(isGermplasmSearchRecord);
  if (!records.length) {
    throw new Error('The Germplasm Search API response did not contain a record with a GID and name.');
  }
  searchRecordsByPage.set(page, records);
  await expect(new GermplasmManagerPage(page).firstGidLink).toBeVisible();
  await firstGermplasm(page);
});

test('Default search: an API result maps to its GID and name in the table', async ({ page }) => {
  await firstGermplasm(page);
});

test('Name: an exact known name finds the configured germplasm and reset restores results', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid, name } = await firstGermplasm(page);
  const initialCount = await manager.totalCount.innerText();
  await manager.filters.exactMatch('Name', name);
  await expect(manager.filters.button('Name')).toContainText(name);
  await expect(manager.gidLink(gid)).toBeVisible();
  await manager.filters.reset();
  await expect(manager.filters.button('Name')).toHaveText('Name :: All');
  await expect(manager.totalCount).toHaveText(initialCount);
});

test('Name: an unknown exact name returns no results and reset recovers', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  await manager.filters.exactMatch('Name', `${unknownGermplasmPrefix}${Date.now()}`);
  await expect(manager.filters.noRecords).toBeVisible();
  await manager.filters.reset();
  await expect(manager.gidLink(gid)).toBeVisible();
});

test('Name: applying an empty exact match leaves the results unfiltered', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  const initialCount = await manager.totalCount.innerText();
  const response = waitForSearchRecords(page);

  await manager.filters.button('Name').click();
  await page.getByRole('radio', { name: 'Exact Match' }).check();
  await page.getByRole('textbox', { name: 'Search Text' }).fill('');
  await expect(manager.filters.applyButton).toBeEnabled();
  await manager.filters.applyButton.click();

  const records = await response;
  expect(records.map(record => String(record.gid))).toContain(gid);
  await expect(manager.totalCount).toHaveText(initialCount);
  await expect(manager.filters.button('Name')).toHaveText('Name :: All');
});

test('GID: a known numeric ID returns its germplasm', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid, name } = await firstGermplasm(page);
  await manager.filters.gid(gid);
  await expect(manager.totalCount).toHaveText('1');
  await expect(manager.row(gid)).toContainText(name);
});

test('GID: an unknown numeric ID returns no results and reset recovers', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  await manager.filters.gid(unknownGids(1, currentGids(page))[0]);
  await expect(manager.filters.noRecords).toBeVisible();
  await manager.filters.reset();
  await expect(manager.gidLink(gid)).toBeVisible();
});

test('GID: nonnumeric input cannot be applied', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  await manager.filters.fillGid(nonNumericValue);
  await expect(manager.filters.applyButton).toBeDisabled();
});

test('GID: multiple existing IDs return only their records', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  const other = await manager.otherGermplasm(gid);
  await manager.filters.gid(`${gid},${other.gid}`);
  await expect(manager.totalCount).toHaveText('2');
  await expect(manager.gidLink(gid)).toBeVisible();
  await expect(manager.gidLink(other.gid)).toBeVisible();
});

test('GID: multiple absent IDs return no records', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  const [first, second] = unknownGids(2, currentGids(page));
  await manager.filters.gid(`${first},${second}`);
  await expect(manager.filters.noRecords).toBeVisible();
  await manager.filters.reset();
  await expect(manager.gidLink(gid)).toBeVisible();
});

test('GID: mixed existing and absent IDs return only matching records', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  const other = await manager.otherGermplasm(gid);
  const [first, second] = unknownGids(2, currentGids(page));
  await manager.filters.gid(`${gid},${other.gid},${first},${second}`);
  await expect(manager.totalCount).toHaveText('2');
  await expect(manager.gidLink(gid)).toBeVisible();
  await expect(manager.gidLink(other.gid)).toBeVisible();
});

test('GID: a nonnumeric item among numeric IDs cannot be applied', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  await manager.filters.fillGid(`${gid},${nonNumericValue}`);
  await expect(manager.filters.applyButton).toBeDisabled();
});

test('GID Range: equal bounds find the configured germplasm', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid, name } = await firstGermplasm(page);
  await manager.filters.add('GID Range');
  await manager.filters.fillGidRange(gid, gid);
  await manager.filters.applyButton.click();
  await expect(manager.totalCount).toHaveText('1');
  await expect(manager.row(gid)).toContainText(name);
});

test('GID Range: either open bound includes a germplasm at the range edge', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  const numericGid = Number(gid);
  await manager.filters.add('GID Range');

  for (const [from, to] of [[String(numericGid - 1), gid], [gid, String(numericGid + 1)]]) {
    const response = waitForSearchRecords(page);
    await manager.filters.fillGidRange(from, to);
    await manager.filters.applyButton.click();
    const records = await response;
    expect(records.map(record => String(record.gid))).toContain(gid);
    await manager.filters.reset();
  }
});

test('GID Range: a lower To value cannot be applied', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  const from = Number(gid);
  await manager.filters.add('GID Range');
  await manager.filters.fillGidRange(String(from + 1), String(from));
  await expect(manager.filters.applyButton).toBeDisabled();
});

test.describe('Search by identity text filters', () => {
  test.describe.configure({ timeout: 180_000 });

  test('Identifier: Germplasm UUID finds a matching record and rejects an unknown value', async ({ page }) => {
    const manager = new GermplasmManagerPage(page);
    const record = searchRecordsByPage.get(page)?.[0];
    if (!record) {
      throw new Error('The Germplasm Search API response did not contain a result record.');
    }
    await verifyOptionalTextFilter(page, manager, 'Germplasm UUID', record.germplasmUUID, 'Match Text');
  });

  test('Identifier: an empty UUID match leaves the results unfiltered', async ({ page }) => {
    const manager = new GermplasmManagerPage(page);
    const record = searchRecordsByPage.get(page)?.[0];
    if (!record) {
      throw new Error('The Germplasm Search API response did not contain a result record.');
    }

    await manager.filters.reset();
    await manager.filters.add('Germplasm UUID');
    const response = waitForSearchRecords(page);
    await manager.filters.button('Germplasm UUID').click();
    await page.getByRole('textbox', { name: 'Match Text' }).fill('');
    await expect(manager.filters.applyButton).toBeEnabled();
    await manager.filters.applyButton.click();

    expect((await response).map(result => String(result.gid))).toContain(String(record.gid));
    await expect(manager.filters.button('Germplasm UUID')).toContainText('All');
    await manager.filters.reset();
    await expect(manager.gidLink(String(record.gid))).toBeVisible();
  });
});

test('Search by: every optional filter can be opened and reset', async ({ page }) => {
  test.setTimeout(300_000);
  const manager = new GermplasmManagerPage(page);
  await exerciseSearchByOptions(page, manager.filters);
});

test('Search by: free-text filters submit letters, digits, special characters, spaces and empty values', async ({ page }) => {
  test.setTimeout(300_000);
  const manager = new GermplasmManagerPage(page);
  const options = await searchByOptionNames(page);
  const testedFilters = new Set<string>();
  const initialCount = await manager.totalCount.innerText();

  for (const filterName of options) {
    for (const inputCase of searchByTextValues) {
      await manager.filters.reset();
      await manager.filters.add(filterName);
      await manager.filters.button(filterName).click();
      const textInput = page.getByRole('textbox', { name: /^(Match Text|Search Text)$/ }).last();
      if (!(await textInput.isVisible().catch(() => false))) {
        await page.keyboard.press('Escape');
        break;
      }

      testedFilters.add(filterName);
      await test.step(`${filterName}: ${inputCase.name}`, async () => {
        const isBlank = !inputCase.value.trim();
        await textInput.fill(inputCase.value);

        if (!isBlank) {
          await expect.soft(
            manager.filters.applyButton,
            `${filterName} should allow submitting ${inputCase.name}`
          ).toBeEnabled();
        }

        if (await manager.filters.applyButton.isEnabled()) {
          const response = waitForSearchSubmission(page);
          await manager.filters.applyButton.click();
          const status = await response;
          expect.soft(status, `${filterName}: ${inputCase.name} should return a successful search`)
            .toBeGreaterThanOrEqual(200);
          expect.soft(status, `${filterName}: ${inputCase.name} should return a successful search`)
            .toBeLessThan(300);
          if (status >= 200 && status < 300 && !isBlank) {
            await expect.soft(
              manager.filters.noRecords,
              `${filterName}: ${inputCase.name} should return no matching records`
            ).toBeVisible({ timeout: 5_000 });
          }
        } else {
          await page.keyboard.press('Escape');
        }

        if (isBlank) {
          await expect.soft(manager.totalCount, `${filterName}: blank input should leave results unfiltered`)
            .toHaveText(initialCount);
        }
      });
    }
  }

  expect([...testedFilters], 'At least one Search by free-text filter should be exercised.').not.toHaveLength(0);
  await manager.filters.reset();
});

test.skip('TC026: merge selected Germplasm into a chosen GID and verify transferred records', async () => {});
test.skip('TC030: code selected Germplasm with a chosen level and naming convention and verify the code', async () => {});
test.skip('TC031: create an inventory lot with a checked transaction and verify complete status', async () => {});
test.skip('TC031: create an inventory lot with an unchecked transaction and verify pending status', async () => {});
