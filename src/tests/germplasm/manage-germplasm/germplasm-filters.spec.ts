import { type Page } from '@playwright/test';
import { expect, test } from '../../../support/authenticated-test';
import { GermplasmManagerPage } from '../../../pages/germplasm-manager-page';
import { type TextMatchType } from '../../../pages/filters';
import { nonNumericValue, unknownGids } from '../../../support/constants/test-data';
import { exerciseSearchByOptions, prepareGermplasmManager, searchByOptionNames } from '../../../util/test-utils';

type GermplasmSearchRecord = {
  gid: string | number;
  names: string;
  germplasmUUID: string;
  reference?: string | null;
  locationName?: string | null;
  methodName?: string | null;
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

function apiGidList(page: Page) {
  const gids = currentGids(page).map(String);
  if (!gids.length) {
    throw new Error('The Germplasm Search API response did not contain any GIDs.');
  }
  return gids;
}

const searchByTextValues = [
  { name: 'letters', value: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  { name: 'digits', value: '0123456789' },
  { name: 'special characters', value: `!@#$%^&*()_+-=[]{}|;:,.<>/?\`~\\'"` },
  { name: 'spaces', value: '   ' },
  { name: 'empty', value: '' }
];

const textInputName = /^(Match Text|Search Text|Starts with|Contains Text)$/;
const matchTypes = ['Starts with', 'Ends with', 'Exact Match', 'Contains'] as const;
const singleTextFilters = [
  'Germplasm UUID', 'Group ID', 'Sample ID', 'Stock ID', 'Location of Origin', 'Location of Use',
  'Reference', 'Breeding Method Name'
];
const matchTypeFilters = [
  'Cross-Female Parent Name', 'Cross-Male Parent Name', 'Group Source Name', 'Immediate Source Name',
  'External Reference Source', 'External Reference ID'
];
const checkboxFilters = [
  'With Inventory Only', 'With Observations Only', 'With Sample Only', 'With Analyzed Data Only',
  'In Program List Only', 'Include Group Members'
];
const dialogOrKeywordFilters = [
  'Germplasm List', 'Study of Use', 'Study of Origin', 'Study of Lot Use', 'Study of Lot Origin',
  'Include Pedigree', 'Attributes', 'Name Types'
];

function randomUnknownText() {
  const pick = (characters: string, length: number) =>
    Array.from({ length }, () => characters[Math.floor(Math.random() * characters.length)]).join('');
  return `${pick('bcdfghjklmnpqrstvwxyz', 5)}${pick('0123456789', 3)}${pick('!@#$%^&*_+=~', 2)}${pick('bcdfghjklmnpqrstvwxyz', 3)}`;
}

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
  await manager.filters.matchText(filterName, randomUnknownText(), inputName);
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

test('TC001: Landing on Manage Germplasm shows the table populated as per the Germplasm Search API response', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Manage Germplasm' })).toBeVisible();
  await expect(page.locator('[data-test="germplasmSearchResultsTable"]')).toBeVisible();
  await expect(new GermplasmManagerPage(page).filters.button('Name')).toBeVisible();
  await expect(new GermplasmManagerPage(page).filters.button('GID')).toBeVisible();
  await firstGermplasm(page);
});

test('TC002: Name: starts with, ends with, exact match and contains find the API germplasm and reset restores results', async ({ page }) => {
  test.setTimeout(180_000);
  const manager = new GermplasmManagerPage(page);
  const { gid, name: rawName } = await firstGermplasm(page);
  const name = rawName.trim();
  const initialCount = await manager.totalCount.innerText();
  const partLength = Math.max(1, Math.ceil(name.length / 2));
  const containsLength = Math.min(name.length, Math.max(3, partLength));
  const containsStart = Math.floor(Math.random() * (name.length - containsLength + 1));
  const cases: { matchType: TextMatchType; value: string }[] = [
    { matchType: 'Starts with', value: name.slice(0, partLength) },
    { matchType: 'Ends with', value: name.slice(-partLength) },
    { matchType: 'Exact Match', value: name },
    { matchType: 'Contains', value: name.slice(containsStart, containsStart + containsLength) },
  ];

  for (const { matchType, value } of cases) {
    await manager.filters.match('Name', matchType, value);
    const confirm = page.getByRole('button', { name: 'Confirm' });
    if (matchType === 'Ends with' || matchType === 'Contains') {
      await confirm.click();
    }
    await expect(manager.filters.button('Name'), `${matchType}: ${value}`).toContainText(value.trim());
    await expect(manager.gidLink(gid), `${matchType}: ${value}`).toBeVisible();
    await manager.filters.reset();
    await expect(manager.filters.button('Name')).toHaveText('Name :: All');
    await expect(manager.totalCount).toHaveText(initialCount);
  }

  const inputs = [
    { kind: 'special characters only', value: '!@#$%^&*()_+-=[]{}|;:.<>/?~' },
    { kind: 'numeric only', value: '0123456789' },
  ];
  await page.keyboard.press('Escape');
  await manager.filters.button('Name').click();
  for (const { matchType } of cases) {
    await page.getByRole('radio', { name: matchType }).check();
    for (const { kind, value } of inputs) {
      await page.getByRole('textbox', { name: 'Search Text' }).fill(value);
      await expect(manager.filters.applyButton, `${matchType}: ${kind}`).toBeEnabled();
    }
  }
  await page.keyboard.press('Escape');
});

test('TC003: Name: unknown text with starts with, ends with, exact match and contains returns no results and reset recovers', async ({ page }) => {
  test.setTimeout(180_000);
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  const unknownName = Array.from({ length: 12 }, () => 'bcdfghjklmnpqrstvwxyz'[Math.floor(Math.random() * 21)]).join('');
  const matchTypes: TextMatchType[] = ['Starts with', 'Ends with', 'Exact Match', 'Contains'];

  for (const matchType of matchTypes) {
    await manager.filters.match('Name', matchType, unknownName);
    if (matchType === 'Ends with' || matchType === 'Contains') {
      await page.getByRole('button', { name: 'Confirm' }).click();
    }
    await expect(manager.filters.noRecords, matchType).toBeVisible();
    await manager.filters.reset();
    await expect(manager.gidLink(gid), matchType).toBeVisible();
  }
});

test('TC004: Name: applying a space with starts with, ends with, exact match and contains is recorded', async ({ page }) => {
  test.setTimeout(180_000);
  const manager = new GermplasmManagerPage(page);
  await firstGermplasm(page);
  const initialCount = await manager.totalCount.innerText();
  const observations: string[] = [];

  for (const matchType of ['Starts with', 'Ends with', 'Exact Match', 'Contains'] as const) {
    await page.keyboard.press('Escape');
    await manager.filters.button('Name').click();
    await page.getByRole('radio', { name: matchType }).check();
    await page.getByRole('textbox', { name: 'Search Text' }).fill(' ');
    const applyEnabled = await manager.filters.applyButton.isEnabled();
    expect(applyEnabled, `${matchType}: apply button`).toBe(true);
    const response = waitForSearchRecords(page);
    await manager.filters.applyButton.click();
    const confirm = page.getByRole('button', { name: 'Confirm' });
    const confirmShown = await confirm.waitFor({ state: 'visible', timeout: 3_000 }).then(() => true, () => false);
    if (confirmShown) {
      await confirm.click();
    }
    const records = await response;
    await page.keyboard.press('Escape');
    const nameFilter = (await manager.filters.button('Name').innerText()).trim();
    const noRecords = await manager.filters.noRecords.isVisible();
    const count = noRecords ? '0' : await manager.totalCount.innerText();
    observations.push(`${matchType}: warning dialog ${confirmShown ? 'shown' : 'not shown'}, filter "${nameFilter}", API records ${records.length}, ${noRecords ? 'no records shown' : `total ${count}`} (unfiltered total ${initialCount})`);
    await expect(manager.filters.button('Name'), matchType).not.toHaveText('Name :: All');
    await manager.filters.reset();
    await expect(manager.filters.button('Name'), matchType).toHaveText('Name :: All');
    await expect(manager.totalCount, matchType).toHaveText(initialCount);
  }

  test.info().annotations.push({ type: 'space-text behaviour', description: observations.join(' | ') });
  await test.info().attach('space-text-behaviour', { body: observations.join('\n'), contentType: 'text/plain' });
  console.log(observations.join('\n'));
});

test('TC005: GID: apply GID in range from the record', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const gids = apiGidList(page);
  const gid = gids[Math.floor(Math.random() * gids.length)];
  const record = searchRecordsByPage.get(page)?.find(candidate => String(candidate.gid) === gid);
  if (!record) {
    throw new Error(`GID ${gid} was not found in the Germplasm Search API response.`);
  }
  await manager.filters.gid(gid);
  await expect(manager.totalCount).toHaveText('1');
  await expect(manager.row(gid)).toContainText(record.names);
  await manager.filters.reset();
  await expect(manager.gidLink(gids[0])).toBeVisible();
});

test('TC006: GID: apply GIDs below and above the API response list limits', async ({ page }) => {
  test.setTimeout(120_000);
  const manager = new GermplasmManagerPage(page);
  const gids = apiGidList(page);
  const [aboveLimit] = unknownGids(1, gids);
  const belowLimit = '0';
  expect(Number(belowLimit)).toBeLessThan(Math.min(...gids.map(Number)));
  expect(Number(aboveLimit)).toBeGreaterThan(Math.max(...gids.map(Number)));

  for (const [limit, absentGid] of [['below', belowLimit], ['above', aboveLimit], ['negative', '-1']]) {
    await manager.filters.fillGid(absentGid);
    if (await manager.filters.applyButton.isEnabled()) {
      await manager.filters.applyButton.click();
      await expect(manager.filters.noRecords, `${limit} limit: ${absentGid}`).toBeVisible();
      await manager.filters.reset();
    } else {
      test.info().annotations.push({ type: 'negative GID', description: `${absentGid} cannot be applied (Apply disabled)` });
      await page.keyboard.press('Escape');
    }
    await expect(manager.gidLink(gids[0]), `${limit} limit: ${absentGid}`).toBeVisible();
  }
});

test('TC007: GID: nonnumeric input and every special character cannot be applied', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const specialCharacters = [...'!@#$%^&*()_+-=[]{}|;:.<>/?`~\\\'"'];
  await manager.filters.fillGid(nonNumericValue);
  await expect(manager.filters.applyButton).toBeDisabled();

  const input = page.getByRole('textbox', { name: 'comma-separated values' });
  for (const character of specialCharacters) {
    await input.fill(character);
    await expect(manager.filters.applyButton, `special character ${character}`).toBeDisabled();
  }
});

test('TC008: GID: multiple existing IDs return only their records', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  const other = await manager.otherGermplasm(gid);
  await manager.filters.gid(`${gid},${other.gid}`);
  await expect(manager.totalCount).toHaveText('2');
  await expect(manager.gidLink(gid)).toBeVisible();
  await expect(manager.gidLink(other.gid)).toBeVisible();
});

test('TC009: GID: multiple absent IDs return no records', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  const [first, second] = unknownGids(2, currentGids(page));
  await manager.filters.gid(`${first},${second}`);
  await expect(manager.filters.noRecords).toBeVisible();
  await manager.filters.reset();
  await expect(manager.gidLink(gid)).toBeVisible();
});

test('TC010: GID: mixed existing and absent IDs return only matching records', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  const other = await manager.otherGermplasm(gid);
  const [first, second] = unknownGids(2, currentGids(page));
  await manager.filters.gid(`${gid},${other.gid},${first},${second}`);
  await expect(manager.totalCount).toHaveText('2');
  await expect(manager.gidLink(gid)).toBeVisible();
  await expect(manager.gidLink(other.gid)).toBeVisible();
});

test('TC011: GID: a nonnumeric item among numeric IDs cannot be applied', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  await manager.filters.fillGid(`${gid},${nonNumericValue}`);
  await expect(manager.filters.applyButton).toBeDisabled();
});

test('TC012: GID Range: equal bounds find the configured germplasm', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid, name } = await firstGermplasm(page);
  await manager.filters.add('GID Range');
  await manager.filters.fillGidRange(gid, gid);
  await manager.filters.applyButton.click();
  await expect(manager.totalCount).toHaveText('1');
  await expect(manager.row(gid)).toContainText(name);
});

test('TC013: GID Range: either open bound includes a germplasm at the range edge', async ({ page }) => {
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

test('TC014: GID Range: a lower To value cannot be applied', async ({ page }) => {
  const manager = new GermplasmManagerPage(page);
  const { gid } = await firstGermplasm(page);
  const from = Number(gid);
  await manager.filters.add('GID Range');
  await manager.filters.fillGidRange(String(from + 1), String(from));
  await expect(manager.filters.applyButton).toBeDisabled();
});

test.describe('Search by identity text filters', () => {
  test.describe.configure({ timeout: 180_000 });

  test('TC015: Identifier: Germplasm UUID finds a matching record and rejects an unknown value', async ({ page }) => {
    const manager = new GermplasmManagerPage(page);
    const record = searchRecordsByPage.get(page)?.[0];
    if (!record) {
      throw new Error('The Germplasm Search API response did not contain a result record.');
    }
    await verifyOptionalTextFilter(page, manager, 'Germplasm UUID', record.germplasmUUID, 'Match Text');
  });

  test('TC016: Identifier: an empty UUID match leaves the results unfiltered', async ({ page }) => {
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

test('TC017: Search by: every optional filter can be opened and reset', async ({ page }) => {
  test.setTimeout(300_000);
  const manager = new GermplasmManagerPage(page);
  await exerciseSearchByOptions(page, manager.filters);
});

type FilterObservation = { label: string; outcome: string };

async function openSearchFilter(manager: GermplasmManagerPage, name: string) {
  await manager.filters.reset();
  await manager.filters.add(name);
  await manager.filters.button(name).click();
}

async function submitSearchFilter(
  page: Page,
  manager: GermplasmManagerPage,
  observations: FilterObservation[],
  label: string,
  apiGid: string,
  expectation?: 'none' | 'known'
) {
  if (!(await manager.filters.applyButton.isEnabled())) {
    observations.push({ label, outcome: 'Apply disabled' });
    await page.keyboard.press('Escape');
    return;
  }
  const post = page.waitForResponse(candidate =>
    new URL(candidate.url()).pathname.endsWith('/germplasm/search') &&
    candidate.request().method() === 'POST', { timeout: 15_000 }).then(response => response.status(), () => 0);
  const get = page.waitForResponse(candidate =>
    new URL(candidate.url()).pathname.endsWith('/germplasm/search') &&
    candidate.request().method() === 'GET', { timeout: 15_000 }).then(
    async response => {
      const body: unknown = await response.json().catch(() => null);
      return Array.isArray(body) ? body.filter(isGermplasmSearchRecord) : null;
    },
    () => null);
  await manager.filters.applyButton.click();
  const confirm = page.getByRole('button', { name: 'Confirm' });
  const warned = await confirm.waitFor({ state: 'visible', timeout: 2_000 }).then(() => true, () => false);
  if (warned) {
    await confirm.click();
  }
  const status = await post;
  const records = status >= 200 && status < 300 ? await get : null;
  await page.keyboard.press('Escape');
  observations.push({
    label,
    outcome: `Apply enabled, search HTTP ${status || 'none'}, warning ${warned ? 'shown' : 'no'}, first-page records ${records ? records.length : 'n/a'}`
  });
  expect.soft(status, `${label}: search should not fail`).toBeGreaterThanOrEqual(200);
  expect.soft(status, `${label}: search should not fail`).toBeLessThan(300);
  if (records && expectation === 'none') {
    expect.soft(records, `${label}: unknown value should return no records`).toHaveLength(0);
  }
  if (records && expectation === 'known') {
    expect.soft(records.map(record => String(record.gid)), `${label}: known value should return the API record`).toContain(apiGid);
  }
}

const textCases: { name: string; value: string; expectation?: 'none' }[] = [
  ...searchByTextValues.map(inputCase => ({ name: inputCase.name, value: inputCase.value })),
  { name: 'random letters, digits and special characters', value: randomUnknownText(), expectation: 'none' },
];

const rangeCases = (apiGid: string) => [
  { name: 'negative range', from: '-5', to: '-1' },
  { name: 'reversed range', from: '10', to: '5' },
  { name: 'range above every GID', from: '999999999', to: '999999999', expectation: 'none' as const },
  { name: 'letters', from: 'abc', to: 'xyz' },
  { name: 'special characters', from: '!@#', to: '$%^' },
  { name: 'empty bounds', from: '', to: '' },
  { name: 'range around the API GID', from: apiGid, to: apiGid, expectation: 'known' as const },
];

const dateCases: { name: string; from: string; to: string; expectation?: 'none' }[] = [
  { name: 'letters', from: 'abc', to: 'xyz' },
  { name: 'special characters', from: '!@#', to: '$%^' },
  { name: 'invalid calendar date', from: '2020-13-45', to: '2020-13-45' },
  { name: 'reversed dates', from: '2025-12-31', to: '2025-01-01' },
  { name: 'future dates', from: '2999-01-01', to: '2999-12-31', expectation: 'none' },
  { name: 'wide valid range', from: '1900-01-01', to: '2999-12-31' },
  { name: 'empty', from: '', to: '' },
];

const searchByFilterNames = [
  ...singleTextFilters, ...matchTypeFilters, 'GID Range', 'Creation Date', ...checkboxFilters,
];

test('TC018.00: Search by: every filter option is either covered by a TC018 sub-case or explicitly not covered', async ({ page }) => {
  const unaccounted = (await searchByOptionNames(page))
    .filter(option => ![...searchByFilterNames, ...dialogOrKeywordFilters].includes(option));
  expect(unaccounted, 'Every Search by option must be covered or explicitly listed as not covered.').toEqual([]);
  test.info().annotations.push({ type: 'not covered', description: dialogOrKeywordFilters.join(', ') });
});

searchByFilterNames.forEach((filterName, index) => {
  const id = String(index + 1).padStart(2, '0');
  test(`TC018.${id}: Search by ${filterName}: positive and negative inputs are applied and outcomes recorded`, async ({ page }) => {
    test.setTimeout(600_000);
    const manager = new GermplasmManagerPage(page);
    const apiRecord = searchRecordsByPage.get(page)?.[0];
    if (!apiRecord) {
      throw new Error('The Germplasm Search API response did not contain a result record.');
    }
    const apiGid = String(apiRecord.gid);
    const initialCount = await manager.totalCount.innerText();
    const observations: FilterObservation[] = [];
    const knownValues: Record<string, string | null | undefined> = {
      'Germplasm UUID': apiRecord.germplasmUUID,
      'Reference': apiRecord.reference,
      'Location of Origin': apiRecord.locationName,
      'Breeding Method Name': apiRecord.methodName,
    };
    const run = (label: string, body: () => Promise<void>) => test.step(label, body);
    const submit = (label: string, expectation?: 'none' | 'known') =>
      submitSearchFilter(page, manager, observations, label, apiGid, expectation);

    if (singleTextFilters.includes(filterName) || matchTypeFilters.includes(filterName)) {
      const hasMatchTypes = matchTypeFilters.includes(filterName);
      for (const matchType of hasMatchTypes ? matchTypes : [undefined]) {
        const cases = hasMatchTypes
          ? textCases.filter(inputCase => ['special characters', 'spaces', 'empty'].includes(inputCase.name) || inputCase.expectation)
          : textCases;
        for (const inputCase of cases) {
          const label = `${filterName}${matchType ? ` [${matchType}]` : ''} | ${inputCase.name}`;
          await run(label, async () => {
            await openSearchFilter(manager, filterName);
            if (matchType) {
              await page.getByRole('radio', { name: matchType }).check();
            }
            await page.getByRole('textbox', { name: textInputName }).last().fill(inputCase.value);
            await submit(label, inputCase.expectation);
          });
        }
      }
      const known = knownValues[filterName];
      if (known) {
        const label = `${filterName} | known API value`;
        await run(label, async () => {
          await openSearchFilter(manager, filterName);
          await page.getByRole('textbox', { name: textInputName }).last().fill(known);
          await submit(label, 'known');
        });
      }
    } else if (filterName === 'GID Range') {
      for (const rangeCase of rangeCases(apiGid)) {
        const label = `GID Range | ${rangeCase.name}`;
        await run(label, async () => {
          await openSearchFilter(manager, 'GID Range');
          const rejected: string[] = [];
          for (const [field, value] of [['Start value', rangeCase.from], ['End value', rangeCase.to]]) {
            await page.getByRole('spinbutton', { name: field }).fill(value).catch(() => rejected.push(field));
          }
          if (rejected.length) {
            observations.push({ label, outcome: `number input rejected the value in: ${rejected.join(', ')}` });
          }
          await submit(label, rangeCase.expectation);
        });
      }
    } else if (filterName === 'Creation Date') {
      for (const dateCase of dateCases) {
        const label = `Creation Date | ${dateCase.name}`;
        await run(label, async () => {
          await openSearchFilter(manager, 'Creation Date');
          const dates = page.getByRole('textbox', { name: 'yyyy-mm-dd' });
          await dates.nth(0).fill(dateCase.from);
          await dates.nth(1).fill(dateCase.to);
          await submit(label, dateCase.expectation);
        });
      }
    } else {
      const label = `${filterName} | checked`;
      await run(label, async () => {
        await openSearchFilter(manager, filterName);
        await page.getByRole('checkbox').last().check();
        await submit(label);
      });
    }

    const report = observations.map(item => `${item.label} => ${item.outcome}`).join('\n');
    await test.info().attach('search-by-outcomes', { body: report, contentType: 'text/plain' });
    console.log(report);
    await manager.filters.reset();
    await expect(manager.totalCount).toHaveText(initialCount);
  });
});

test.skip('TC019: merge selected Germplasm into a chosen GID and verify transferred records', async () => {});
test.skip('TC020: code selected Germplasm with a chosen level and naming convention and verify the code', async () => {});
test.skip('TC021: create an inventory lot with a checked transaction and verify complete status', async () => {});
test.skip('TC022: create an inventory lot with an unchecked transaction and verify pending status', async () => {});
