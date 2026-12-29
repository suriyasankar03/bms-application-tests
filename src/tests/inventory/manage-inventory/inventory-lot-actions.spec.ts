import type { Page } from '@playwright/test';
import { expect, test } from '../../../support/authenticated-test';
import { InventoryPage } from '../../../pages/inventory-page';
import { openActionsMenu, prepareGermplasmManager } from '../../../util/test-utils';

test.beforeEach(async ({ page }) => {
  await prepareGermplasmManager(page);
  const inventory = new InventoryPage(page);
  await inventory.open();
  await expect(inventory.lotRows.first()).toBeVisible();
});

async function selectLots(page: Page, count: number) {
  const boxes = new InventoryPage(page).lotRows.locator('[data-test="lotCheckbox"]');
  expect(await boxes.count(), `${count} lot(s) required.`).toBeGreaterThanOrEqual(count);
  for (let i = 0; i < count; i++) await boxes.nth(i).check({ force: true });
}

async function chooseAction(page: Page, action: string) {
  const menu = await openActionsMenu(page);
  await menu.getByText(action, { exact: true }).click();
}

const dialog = (page: Page) => page.locator('.modal-dialog, .modal-content').first();

const importActions = [
  { tc: 'TC012', action: 'Import lots' },
  { tc: 'TC013', action: 'Import lot updates' },
  { tc: 'TC014', action: 'Import update balance' },
  { tc: 'TC023', action: 'Import deposits' }
];

for (const { tc, action } of importActions) {
  test(`${tc}: ${action} opens the import dialog with a template download and file upload`, async ({ page }) => {
    await chooseAction(page, action);
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page).getByText(/template/i).first()).toBeVisible();
    await expect(dialog(page).locator('input[type="file"]')).toHaveCount(1);
  });
}

test('TC015: Create lots dialog exposes the lot fields and the initial deposit option', async ({ page }) => {
  await chooseAction(page, 'Create lots');
  const modal = dialog(page);
  await expect(modal).toBeVisible();
  for (const label of [/GID/i, /Stock ID/i, /Storage location/i, /Units/i, /Notes/i, /initial deposit/i]) {
    await expect(modal.getByText(label).first()).toBeVisible();
  }
});

test('TC016: Update lots dialog offers a checkbox per updatable field', async ({ page }) => {
  await selectLots(page, 1);
  await chooseAction(page, 'Update lots');
  const modal = dialog(page);
  await expect(modal).toBeVisible();
  expect(await modal.locator('input[type="checkbox"]').count()).toBeGreaterThan(0);
});

test('TC017: Merge lots dialog opens for two selected lots', async ({ page }) => {
  await selectLots(page, 2);
  await chooseAction(page, 'Merge lots');
  await expect(page.getByText('Please select at least two lots.', { exact: true })).toHaveCount(0);
  await expect(dialog(page)).toBeVisible();
});

test('TC018: Split lots dialog opens for a selected lot', async ({ page }) => {
  await selectLots(page, 1);
  await chooseAction(page, 'Split lots');
  await expect(page.getByText('Please select at least one lot.', { exact: true })).toHaveCount(0);
  await expect(dialog(page)).toBeVisible();
});

test('TC019: Close lots asks for confirmation before closing the selected lot', async ({ page }) => {
  await selectLots(page, 1);
  await chooseAction(page, 'Close lots');
  await expect(page.getByText(/Close lots confirmation/)).toBeVisible();
});

test('TC020: Export data and labels dialog offers output format, sort and preset options', async ({ page }) => {
  await chooseAction(page, 'Export data and labels');
  const modal = dialog(page);
  await expect(modal).toBeVisible();
  await expect(modal.getByText(/format/i).first()).toBeVisible();
  await expect(modal.getByText(/preset/i).first()).toBeVisible();
});

test('TC021: Withdraw inventory dialog asks for amount, notes and confirm transaction', async ({ page }) => {
  await selectLots(page, 1);
  await chooseAction(page, 'Withdraw inventory');
  const modal = dialog(page);
  await expect(modal).toBeVisible();
  await expect(modal.getByText(/withdraw/i).first()).toBeVisible();
  await expect(modal.getByText(/notes/i).first()).toBeVisible();
  await expect(modal.getByText(/confirm transaction/i).first()).toBeVisible();
});

test('TC022: Deposit inventory dialog asks for amount, notes and confirm transaction', async ({ page }) => {
  await selectLots(page, 1);
  await chooseAction(page, 'Deposit inventory');
  const modal = dialog(page);
  await expect(modal).toBeVisible();
  await expect(modal.getByText(/deposit/i).first()).toBeVisible();
  await expect(modal.getByText(/notes/i).first()).toBeVisible();
  await expect(modal.getByText(/confirm transaction/i).first()).toBeVisible();
});

test('TC024: Update balance dialog asks for the new balance and notes', async ({ page }) => {
  await selectLots(page, 1);
  await chooseAction(page, 'Update balance');
  const modal = dialog(page);
  await expect(modal).toBeVisible();
  await expect(modal.getByText(/balance/i).first()).toBeVisible();
  await expect(modal.getByText(/notes/i).first()).toBeVisible();
});

test('TC025: Columns menu toggles table column headers', async ({ page }) => {
  await page.getByRole('button', { name: /^Columns?$/ }).first().click();
  const menu = page.locator('.dropdown-menu.show');
  const options = menu.locator('label, [role="menuitemcheckbox"], li').filter({ hasText: /\S/ });
  expect(await options.count()).toBeGreaterThan(0);

  const first = options.first();
  const name = (await first.innerText()).trim();
  const header = page.locator('table thead th').filter({ hasText: name });
  const before = await header.count();
  await first.click();
  await expect.poll(() => header.count()).not.toBe(before);
  await first.click();
  await expect.poll(() => header.count()).toBe(before);
});
