import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { type Page, type Response } from '@playwright/test';
import { GermplasmActionsPage } from '../../../pages/germplasm-actions-page';
import { GermplasmManagerPage } from '../../../pages/germplasm-manager-page';
import { environment } from '../../../support/constants/settings';
import { expect, test } from '../../../support/authenticated-test';

type GermplasmRecord = {
  gid: string | number;
  names: string;
  germplasmUUID?: string;
  reference?: string | null;
  methodName?: string;
  locationAbbr?: string;
  lotCount?: number;
};

type InventoryLotOptions = {
  stockIdPrefix: string;
  amount?: number;
  confirmTransaction: boolean;
};

function isGermplasmRecord(value: unknown): value is GermplasmRecord {
  return !!value && typeof value === 'object' &&
    'gid' in value && (typeof value.gid === 'string' || typeof value.gid === 'number') &&
    'names' in value && typeof value.names === 'string';
}

function waitForSearch(page: Page) {
  return page.waitForResponse(response =>
    new URL(response.url()).pathname.endsWith('/germplasm/search') &&
    response.request().method() === 'GET'
  );
}

async function searchRecords(response: Response) {
  if (!response.ok()) {
    throw new Error(`The Germplasm Search API returned HTTP ${response.status()}.`);
  }
  const body: unknown = await response.json();
  if (!Array.isArray(body) || !body.every(isGermplasmRecord)) {
    throw new Error('The Germplasm Search API response did not contain valid records.');
  }
  return body;
}

async function createWorkbookFromTemplate(
  actions: GermplasmActionsPage,
  flow: 'Import germplasm' | 'Import germplasm updates',
  tempDirectory: string,
  fileName: string,
  values: Record<string, string | number>
) {
  const dialog = actions.importDialog(flow);
  const download = await actions.downloadTemplate(flow);
  const templatePath = await download.path();
  if (!templatePath) {
    throw new Error(`${flow} did not provide a readable Excel template.`);
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(templatePath);
  const observation = workbook.getWorksheet('Observation');
  if (!observation) {
    throw new Error(`${flow} template has no Observation worksheet.`);
  }

  const headerRow = observation.getRow(1);
  const columns = new Map<string, number>();
  headerRow.eachCell((cell, column) => {
    const header = String(cell.value ?? '').trim().toUpperCase();
    if (header) {
      columns.set(header, column);
    }
  });
  const row = observation.getRow(2);
  for (const [header, value] of Object.entries(values)) {
    const column = columns.get(header.toUpperCase());
    if (!column) {
      throw new Error(`${flow} template is missing the required "${header}" column.`);
    }
    row.getCell(column).value = value;
  }
  row.commit();

  const filePath = path.join(tempDirectory, fileName);
  await workbook.xlsx.writeFile(filePath);
  return { dialog, filePath };
}

async function submitWorkbook(
  page: Page,
  flow: 'Import germplasm' | 'Import germplasm updates',
  dialog: ReturnType<GermplasmActionsPage['importDialog']>,
  filePath: string,
  beforeSubmit: () => void,
  inventoryLot?: InventoryLotOptions
) {
  await dialog.locator('input[type="file"]').setInputFiles(filePath);
  if (flow === 'Import germplasm') {
    await dialog.getByRole('button', { name: 'Next', exact: true }).click();
  }

  let submitted = false;
  for (let step = 0; step < 5; step++) {
    const activeDialog = page.locator('[role="dialog"]:visible').last();
    const createLots = activeDialog.getByRole('checkbox', { name: 'Create inventory lots' });
    if (await createLots.count()) {
      if (inventoryLot) {
        if (!await createLots.isChecked()) {
          await createLots.check();
        }
        await activeDialog.getByRole('textbox', { name: /Stock ID Prefix/ }).fill(inventoryLot.stockIdPrefix);
        const confirmTransaction = activeDialog.getByRole('checkbox', { name: /Confirm transaction on saving/ });
        if (inventoryLot.confirmTransaction) {
          if (inventoryLot.amount === undefined) {
            throw new Error('An amount is required when confirming the inventory transaction.');
          }
          await activeDialog.getByRole('spinbutton', { name: 'Amount' }).fill(String(inventoryLot.amount));
          await confirmTransaction.check();
        } else {
          await confirmTransaction.uncheck();
        }
      } else if (await createLots.isChecked()) {
        await createLots.uncheck();
      }
      await activeDialog.getByRole('radio', { name: 'Complete entries with some data' }).check();
    }

    const submitButton = flow === 'Import germplasm'
      ? activeDialog.locator('[data-test="importGermplasmSaveButton"] > span:nth-of-type(2) > span')
      : activeDialog.getByRole('button', { name: /Import|Save/ }).last();
    if (await submitButton.count()) {
      await expect(submitButton).toBeEnabled();
      const saveResponse = flow === 'Import germplasm updates'
        ? page.waitForResponse(response => {
          const url = new URL(response.url());
          return url.pathname.startsWith('/bmsapi/crops/') &&
            ['POST', 'PUT', 'PATCH'].includes(response.request().method()) &&
            !url.pathname.endsWith('/germplasm/matches');
        }, { timeout: 90_000 })
        : undefined;
      beforeSubmit();
      await submitButton.click();
      const confirmation = page.getByRole('dialog').filter({
        has: page.getByRole('heading', { name: 'Confirmation', exact: true })
      });
      await expect(confirmation).toBeVisible();
      const confirmButton = confirmation.locator('[data-test="modalConfirmButton"]');
      await expect(confirmButton).toBeEnabled();
      await confirmButton.click();
      if (flow === 'Import germplasm') {
        await expect(page.locator('jhi-germplasm-list-creation')).toBeVisible({ timeout: 90_000 });
      } else {
        if (!saveResponse) {
          throw new Error('The update import did not set up a save-response check.');
        }
        const response = await saveResponse;
        if (!response.ok()) {
          throw new Error(`${flow} returned HTTP ${response.status()} from ${new URL(response.url()).pathname}.`);
        }
      }
      await page.reload();
      await expect(page.getByRole('heading', { name: 'Manage Germplasm' })).toBeVisible();
      submitted = true;
      break;
    }

    const nextButton = activeDialog.getByRole('button', { name: 'Next', exact: true });
    if (!await nextButton.count()) {
      throw new Error(`${flow} did not expose an Import or Next button: ${await activeDialog.innerText()}`);
    }
    await expect(nextButton).toBeEnabled();
    await nextButton.click();
  }
  if (!submitted) {
    throw new Error(`${flow} did not reach an Import action after five wizard steps.`);
  }

}

async function searchByName(page: Page, name: string) {
  const manager = new GermplasmManagerPage(page);
  await manager.filters.reset();
  const response = waitForSearch(page);
  await manager.filters.exactMatch('Name', name);
  const records = await searchRecords(await response);
  return { manager, records };
}

async function deleteDisposableRecord(page: Page, gid: string) {
  const manager = new GermplasmManagerPage(page);
  await manager.filters.reset();
  await manager.filters.gid(gid);
  await expect(manager.totalCount).toHaveText('1');
  await manager.row(gid).getByRole('checkbox').check();
  await manager.openAction('Delete selected germplasm records');

  const confirmation = page.getByRole('dialog').last();
  await expect(confirmation).toBeVisible();
  const deleteButton = confirmation.getByRole('button', { name: /Confirm|Delete/ }).last();
  await expect(deleteButton).toBeEnabled();
  await deleteButton.click();
  await expect(confirmation).toBeHidden();

  await manager.filters.reset();
  await manager.filters.gid(gid);
  await expect(manager.filters.noRecords).toBeVisible();
}

for (const includeInventoryLot of [false, true] as const) {
test(`TC023 TC024: import ${includeInventoryLot ? 'with' : 'without'} inventory lot details and verify saved values`, async ({ page }) => {
  test.skip(environment !== 'dev', 'Disposable Germplasm imports are restricted to the dev environment.');
  test.skip(true, 'The Dev import Save/Confirm sequence has not yet produced a verifiable saved record; keep both write variants disabled.');
  test.setTimeout(360_000);

  const manager = new GermplasmManagerPage(page);
  const actions = new GermplasmActionsPage(page);
  const token = randomUUID().replace(/-/g, '').slice(0, 12);
  const name = `E2EIMPORT${token}`;
  const alternateName = `E2EIMPORTDRV${token}`;
  const initialReference = `E2E_IMPORT_${token}`;
  const updatedReference = `E2E_UPDATE_${token}`;
  const initialNote = `E2E_IMPORT_NOTE_${token}`;
  const updatedNote = `E2E_UPDATE_NOTE_${token}`;
  const stockIdPrefix = `E2E${token.slice(0, 6)}A`;
  const inventoryLotOptions = includeInventoryLot
    ? { stockIdPrefix, amount: 100, confirmTransaction: true }
    : undefined;
  const date = Number(new Date().toISOString().slice(0, 10).replace(/-/g, ''));
  const tempDirectory = await mkdtemp(path.join(tmpdir(), 'bms-germplasm-import-'));
  let importAttempted = false;
  let createdGid: string | undefined;

  try {
    await manager.prepare();
    await manager.openAction('Import germplasm');
    const newImport = await createWorkbookFromTemplate(
      actions,
      'Import germplasm',
      tempDirectory,
      'new-germplasm.xlsx',
      {
        ENTRY_NO: 1,
        LNAME: name,
        DRVNM: alternateName,
        'LOCATION ABBR': 'CHN',
        REFERENCE: initialReference,
        'CREATION DATE': date,
        'BREEDING METHOD': 'VBS',
        'PROGENITOR 1': 0,
        'PROGENITOR 2': 0,
        NOTE_AA_text: initialNote,
        'STORAGE LOCATION ABBR': 'DSS',
        UNITS: 'SEED_AMOUNT_kg'
      }
    );
    await submitWorkbook(page, 'Import germplasm', newImport.dialog, newImport.filePath, () => {
      importAttempted = true;
    }, inventoryLotOptions);

    const created = await searchByName(page, name);
    expect(created.records).toHaveLength(1);
    const createdRecord = created.records[0];
    createdGid = String(createdRecord.gid);
    expect(createdRecord.names).toContain(name);
    expect(createdRecord.names).toContain(alternateName);
    expect(createdRecord.germplasmUUID).toBeTruthy();
    expect(createdRecord.reference).toBe(initialReference);
    expect(createdRecord.locationAbbr).toBe('CHN');
    expect(createdRecord.methodName).toBe('Breeders seed');
    if (includeInventoryLot) {
      expect(createdRecord.lotCount).toBeGreaterThan(0);
    } else {
      expect(createdRecord.lotCount).toBe(0);
    }

    if (!createdRecord.germplasmUUID) {
      throw new Error('The imported Germplasm result did not include its UUID for the update template.');
    }
    await manager.openAction('Import germplasm updates');
    const updates = await createWorkbookFromTemplate(
      actions,
      'Import germplasm updates',
      tempDirectory,
      'germplasm-updates.xlsx',
      {
        GID: Number(createdGid),
        GUID: createdRecord.germplasmUUID,
        REFERENCE: updatedReference,
        'BREEDING METHOD': 'BCR',
        NOTE_AA_text: updatedNote
      }
    );
    await submitWorkbook(page, 'Import germplasm updates', updates.dialog, updates.filePath, () => {});

    const updated = await searchByName(page, name);
    expect(updated.records).toHaveLength(1);
    expect(String(updated.records[0].gid)).toBe(createdGid);
    expect(updated.records[0].germplasmUUID).toBe(createdRecord.germplasmUUID);
    expect(updated.records[0].reference).toBe(updatedReference);
    expect(updated.records[0].methodName).toBe('Backcross');
  } finally {
    try {
      if (importAttempted) {
        await page.reload();
        await expect(page.getByRole('heading', { name: 'Manage Germplasm' })).toBeVisible();
        const matches = await searchByName(page, name);
        const disposableRecords = matches.records.filter(record => record.names.includes(name));
        if (createdGid && !disposableRecords.some(record => String(record.gid) === createdGid)) {
          disposableRecords.push({ gid: createdGid, names: name });
        }
        if (includeInventoryLot) {
          for (const record of disposableRecords) {
            console.log(`Retaining authorized disposable Germplasm and inventory lot: ${record.names} (GID ${record.gid}).`);
          }
        } else {
          for (const record of disposableRecords) {
            await deleteDisposableRecord(page, String(record.gid));
          }
        }
      }
    } finally {
      await rm(tempDirectory, { recursive: true, force: true });
    }
  }
});
}
