import { expect, ontologyTabs, openOntologyTab, test } from './ontology-helpers';

const singular: Record<string, string> = {
  Variables: 'Variable',
  Properties: 'Property',
  Methods: 'Method',
  Scales: 'Scale'
};

test.describe('Crop Administration - Manage Ontologies - create', () => {
  for (const { tab, nameFilter } of ontologyTabs) {
    test(`TC008 ${tab}: create new ${singular[tab].toLowerCase()}`, async ({ page }) => {
      const panel = await openOntologyTab(page, tab);
      const name = `AUTO_${singular[tab].toUpperCase()}_${Date.now()}`;

      await panel.getByRole('button', { name: `New ${singular[tab]}` }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: `Create ${singular[tab]}` })).toBeVisible();
      await dialog.locator('input[type="text"]').first().fill(name);
      await dialog.locator('textarea').first().fill(`Automated ${singular[tab].toLowerCase()} ${name}`);

      const dropdowns = dialog.locator('ng-select');
      for (let index = 0; index < await dropdowns.count(); index++) {
        const dropdown = dropdowns.nth(index);
        await dropdown.click();
        // The first variable type (Analysis) reveals an extra required field, so use a plain type.
        const option = (await dropdown.getAttribute('class'))?.includes('ng-select-multiple')
          ? page.locator('ng-dropdown-panel .ng-option', { hasText: 'Study Detail' })
          : page.locator('ng-dropdown-panel .ng-option').first();
        await option.click();
        await dialog.getByRole('heading', { name: `Create ${singular[tab]}` }).click();
      }
      const category = dialog.getByPlaceholder('Name');
      if (await category.count()) {
        await category.first().fill('AUTO_CATEGORY');
        await dialog.getByPlaceholder('Description').fill('Automated category');
      }

      await expect(dialog.getByRole('button', { name: 'Create' })).toBeEnabled();
      await dialog.getByRole('button', { name: 'Create' }).click();
      await expect(dialog).toBeHidden();

      await panel.getByRole('button', { name: `${nameFilter} :: All` }).click();
      const popover = page.getByRole('tooltip').filter({ has: page.getByRole('radio') });
      await popover.getByRole('radio', { name: 'Exact Match' }).check();
      await popover.getByRole('textbox', { name: 'Search Text' }).fill(name);
      await popover.getByRole('button', { name: 'Apply', exact: true }).click();
      await expect(panel.getByRole('link', { name, exact: true })).toBeVisible();
    });
  }
});
