import {
  cropSettingsTabs,
  expect,
  filterableTabs,
  openCropSettingsTab,
  selectItemsPerPage,
  test
} from './crop-settings-helpers';

const summaryPattern = /Showing 1 - (\d+) of (\d+) items/;

test.describe('Crop Administration - Manage Crop Settings', () => {
  test('TC012 crop settings has Locations, Breeding Methods, Germplasm Name Types and Parameters tabs', async ({ page }) => {
    await openCropSettingsTab(page, 'Locations');
    await expect(page.getByRole('navigation').first().getByRole('link')).toHaveText(cropSettingsTabs);
  });

  for (const { tab, nameFilter, extraSearchBy, newDialogTitle, newDialogFields } of filterableTabs) {
    test.describe(tab, () => {
      test(`TC012 ${tab}: filter table collapses and expands`, async ({ page }) => {
        const panel = await openCropSettingsTab(page, tab);
        const searchBy = panel.getByRole('combobox', { name: 'Search by' });
        await expect(searchBy).toBeVisible();
        await panel.locator('strong', { hasText: 'Filter table' }).click();
        await expect(searchBy).toBeHidden();
        await panel.locator('strong', { hasText: 'Filter table' }).click();
        await expect(searchBy).toBeVisible();
      });

      test(`TC012 ${tab}: default filter on landing`, async ({ page }) => {
        const panel = await openCropSettingsTab(page, tab);
        await expect(panel.getByRole('button', { name: `${nameFilter} :: All`, exact: true })).toBeVisible();
        await expect(panel.locator('.column-filter-badge')).toHaveCount(1);
      });

      test(`TC012 ${tab}: reset all filters clears applied values`, async ({ page }) => {
        const panel = await openCropSettingsTab(page, tab);
        const summary = panel.getByText(/Showing \d/).first();
        const initialSummary = await summary.innerText();
        const names = (await panel.locator('tbody tr td:first-child').allTextContents()).map(name => name.trim());
        const firstName = names.find(name => /^[A-Za-z0-9 _-]+$/.test(name))!;

        await panel.getByRole('combobox', { name: 'Search by' }).selectOption({ label: extraSearchBy });
        await panel.getByRole('button', { name: '+' }).click();
        await expect(panel.getByRole('button', { name: `${extraSearchBy} :: All` })).toBeVisible();

        await panel.getByRole('button', { name: `${nameFilter} :: All` }).click();
        const popover = page.getByRole('tooltip').filter({ has: page.getByRole('radio') });
        await popover.getByRole('radio', { name: 'Exact Match' }).check();
        await popover.getByRole('textbox', { name: 'Search Text' }).fill(firstName);
        await popover.getByRole('button', { name: 'Apply', exact: true }).click();
        await expect(summary).not.toHaveText(initialSummary);
        await expect(panel.locator('tbody tr td:first-child').first()).toHaveText(firstName);

        await panel.getByRole('button', { name: /Reset all filters/ }).click();
        await expect(summary).toHaveText(initialSummary);
        await expect(panel.getByRole('button', { name: `${nameFilter} :: All` })).toBeVisible();
      });

      test(`TC012 ${tab}: remove filter keeps only default filter`, async ({ page }) => {
        const panel = await openCropSettingsTab(page, tab);
        await panel.getByRole('combobox', { name: 'Search by' }).selectOption({ label: extraSearchBy });
        await panel.getByRole('button', { name: '+' }).click();
        const extra = panel.getByRole('button', { name: `${extraSearchBy} :: All` });
        await expect(extra).toBeVisible();
        await expect(panel.locator('.column-filter-badge')).toHaveCount(2);

        await panel.locator('button.btn-outline-danger').click();
        await expect(extra).toBeHidden();
        await expect(panel.locator('.column-filter-badge')).toHaveCount(1);
        await expect(panel.getByRole('button', { name: `${nameFilter} :: All` })).toBeVisible();
      });

      test(`TC012 ${tab}: items per page limits the result count`, async ({ page }) => {
        const panel = await openCropSettingsTab(page, tab);
        for (const size of ['50', '20']) {
          await selectItemsPerPage(page, size);
          const summary = panel.getByText(summaryPattern).first();
          await expect(summary).toBeVisible();
          const [, shown, total] = (await summary.innerText()).match(summaryPattern)!.map(Number);
          expect(shown).toBe(Math.min(Number(size), total));
          await expect(panel.locator('tbody tr')).toHaveCount(shown);
        }
      });

      test(`TC012 ${tab}: column sort and clear sort`, async ({ page }) => {
        const panel = await openCropSettingsTab(page, tab);
        const firstRow = panel.locator('tbody tr').first();
        const defaultFirst = (await firstRow.textContent())!;
        const nameHeader = panel.locator('th').first();

        await nameHeader.click();
        await expect(nameHeader.locator('.fa-sort-asc')).toBeVisible();
        await expect(firstRow).not.toHaveText(defaultFirst);

        await panel.getByText('Clear sort').click();
        await expect(firstRow).toHaveText(defaultFirst);

        await nameHeader.click();
        await nameHeader.click();
        await expect(nameHeader.locator('.fa-sort-desc')).toBeVisible();
      });

      test(`TC012 ${tab}: new dialog opens with its fields and can be cancelled`, async ({ page }) => {
        const panel = await openCropSettingsTab(page, tab);
        await panel.getByRole('button', { name: 'New', exact: true }).click();
        const dialog = page.getByRole('dialog');
        await expect(dialog.getByRole('heading', { name: newDialogTitle })).toBeVisible();
        for (const field of newDialogFields) {
          await expect(dialog.locator(`[name="${field}"]`).first()).toBeVisible();
        }
        await expect(dialog.getByRole('button', { name: 'Create' })).toBeDisabled();
        await dialog.getByRole('button', { name: 'Cancel' }).click();
        await expect(dialog).toBeHidden();
      });
    });
  }

  test.describe('Germplasm Name Types', () => {
    const tab = 'Germplasm Name Types';

    test('TC012 Germplasm Name Types: column sort toggles order', async ({ page }) => {
      const panel = await openCropSettingsTab(page, tab);
      const firstRow = panel.locator('tbody tr').first();
      const defaultFirst = (await firstRow.textContent())!;
      const codeHeader = panel.locator('th').first();
      await expect(codeHeader.locator('.fa-sort-asc')).toBeVisible();

      await codeHeader.click();
      await expect(codeHeader.locator('.fa-sort-desc')).toBeVisible();
      await expect(firstRow).not.toHaveText(defaultFirst);

      await codeHeader.click();
      await expect(codeHeader.locator('.fa-sort-asc')).toBeVisible();
      await expect(firstRow).toHaveText(defaultFirst);
    });

    test('TC012 Germplasm Name Types: column filter applies and resets', async ({ page }) => {
      const panel = await openCropSettingsTab(page, tab);
      const summary = panel.getByText(/Showing \d/).first();
      const initialSummary = await summary.innerText();
      const popover = page.getByRole('tooltip').filter({ has: page.getByPlaceholder('Contains Text') });

      await panel.locator('th').first().locator('i.fa-filter').click();
      await popover.getByPlaceholder('Contains Text').fill('ACC');
      await popover.getByRole('button', { name: 'Apply', exact: true }).click();
      await expect(summary).not.toHaveText(initialSummary);
      const codes = await panel.locator('tbody tr td:first-child').allTextContents();
      expect(codes.length).toBeGreaterThan(0);
      for (const code of codes) {
        expect(code.toUpperCase()).toContain('ACC');
      }

      const reset = popover.getByRole('button', { name: 'Reset' });
      if (!await reset.isVisible()) {
        await panel.locator('th').first().locator('i.fa-filter').click();
      }
      await reset.click();
      await expect(summary).toHaveText(initialSummary);
    });

    test('TC012 Germplasm Name Types: items per page limits the result count', async ({ page }) => {
      const panel = await openCropSettingsTab(page, tab);
      for (const size of ['50', '20']) {
        await selectItemsPerPage(page, size);
        const summary = panel.getByText(summaryPattern).first();
        await expect(summary).toBeVisible();
        const [, shown, total] = (await summary.innerText()).match(summaryPattern)!.map(Number);
        expect(shown).toBe(Math.min(Number(size), total));
        await expect(panel.locator('tbody tr')).toHaveCount(shown);
      }
    });

    test('TC012 Germplasm Name Types: new dialog opens with its fields and can be cancelled', async ({ page }) => {
      const panel = await openCropSettingsTab(page, tab);
      await panel.getByRole('button', { name: 'New', exact: true }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Create Name Type' })).toBeVisible();
      for (const field of ['code', 'name', 'description']) {
        await expect(dialog.locator(`[name="${field}"]`).first()).toBeVisible();
      }
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
    });
  });

  test('TC012 Parameters: lists key, value and description columns', async ({ page }) => {
    const panel = await openCropSettingsTab(page, 'Parameters');
    await expect(panel.getByRole('columnheader')).toHaveText(['Key', 'Value', 'Description']);
    await expect(panel.getByRole('cell', { name: 'btype', exact: true })).toBeVisible();
    expect(await panel.locator('tbody tr').count()).toBeGreaterThan(0);
  });
});
