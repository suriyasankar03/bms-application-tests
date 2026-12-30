import { expect, ontologyTabs, openOntologyTab, tabNames, test } from './ontology-helpers';

test.describe('Crop Administration - Manage Ontologies', () => {
  test('TC001 ontologies has Variables, Properties, Methods and Scales tabs', async ({ page }) => {
    await openOntologyTab(page, 'Variables');
    const tabLinks = page.getByRole('navigation').first().getByRole('link');
    await expect(tabLinks).toHaveText(tabNames);
  });

  for (const { tab, nameFilter, defaultFilters, extraSearchBy } of ontologyTabs) {
    test.describe(tab, () => {
      test(`TC002 ${tab}: filter table collapses and expands`, async ({ page }) => {
        const panel = await openOntologyTab(page, tab);
        const searchBy = panel.getByRole('combobox', { name: 'Search by' });
        await expect(searchBy).toBeVisible();
        await panel.locator('strong', { hasText: 'Filter table' }).click();
        await expect(searchBy).toBeHidden();
        await panel.locator('strong', { hasText: 'Filter table' }).click();
        await expect(searchBy).toBeVisible();
      });

      test(`TC003 ${tab}: default filter options on landing`, async ({ page }) => {
        const panel = await openOntologyTab(page, tab);
        for (const filter of defaultFilters) {
          await expect(panel.getByRole('button', { name: filter, exact: true })).toBeVisible();
        }
        await expect(panel.locator('.column-filter-badge')).toHaveCount(defaultFilters.length);
      });

      test(`TC004 ${tab}: reset all filters clears applied values`, async ({ page }) => {
        const panel = await openOntologyTab(page, tab);
        const summary = panel.getByText(/Showing .* items/);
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

      test(`TC005 ${tab}: clear filters button keeps only default filters`, async ({ page }) => {
        const panel = await openOntologyTab(page, tab);
        await panel.getByRole('combobox', { name: 'Search by' }).selectOption({ label: extraSearchBy });
        await panel.getByRole('button', { name: '+' }).click();
        const extra = panel.getByRole('button', { name: `${extraSearchBy} :: All` });
        await expect(extra).toBeVisible();
        await expect(panel.locator('.column-filter-badge')).toHaveCount(defaultFilters.length + 1);

        await panel.locator('button.btn-outline-danger').click();
        await expect(extra).toBeHidden();
        await expect(panel.locator('.column-filter-badge')).toHaveCount(defaultFilters.length);
        for (const filter of defaultFilters) {
          await expect(panel.getByRole('button', { name: filter, exact: true })).toBeVisible();
        }
      });

      test(`TC006 ${tab}: records per page limits the result count`, async ({ page }) => {
        const panel = await openOntologyTab(page, tab);
        const perPage = panel.getByRole('combobox').filter({ hasText: '75' });
        for (const size of ['50', '20']) {
          await perPage.selectOption(size);
          const summary = panel.getByText(/Showing 1 - \d+ of \d+ items/);
          await expect(summary).toBeVisible();
          const [, shown, total] = (await summary.innerText()).match(/1 - (\d+) of (\d+)/)!.map(Number);
          expect(shown).toBe(Math.min(Number(size), total));
          await expect(panel.locator('tbody tr')).toHaveCount(shown);
        }
      });

      test(`TC007 ${tab}: column sort and clear sort`, async ({ page }) => {
        const panel = await openOntologyTab(page, tab);
        const firstRow = panel.locator('tbody tr').first();
        const defaultFirst = (await firstRow.textContent())!;
        const nameHeader = panel.getByRole('columnheader', { name: /^Name/ });
        await expect(nameHeader.locator('.fa-sort-asc')).toBeVisible();

        await nameHeader.click();
        await expect(nameHeader.locator('.fa-sort-desc')).toBeVisible();
        await expect(firstRow).not.toHaveText(defaultFirst);

        await nameHeader.click();
        await expect(nameHeader.locator('.fa-sort-asc')).toBeVisible();
        await expect(firstRow).toHaveText(defaultFirst);

        await nameHeader.click();
        await expect(nameHeader.locator('.fa-sort-desc')).toBeVisible();
        await panel.getByRole('button', { name: 'Clear sort' }).click();
        await expect(firstRow).toHaveText(defaultFirst);
      });
    });
  }
});
