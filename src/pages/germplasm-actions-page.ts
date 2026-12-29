import { expect, type Page } from '@playwright/test';

export class GermplasmActionsPage {
  constructor(private readonly page: Page) {}

  importDialog(name: 'Import germplasm' | 'Import germplasm updates') {
    return this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name, exact: name === 'Import germplasm' })
    });
  }

  get importError() {
    return this.page.getByText(/Wrong name for Observation sheet or the file has no data/i);
  }

  async downloadTemplate(flow: 'Import germplasm' | 'Import germplasm updates') {
    const dialog = this.importDialog(flow);
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      dialog.getByRole('link', { name: 'here', exact: true }).first().click()
    ]);
    return download;
  }

  async selectGidExport() {
    await expect(this.page.getByRole('heading', { name: 'EXPORT DATA / LABEL PRINTING' })).toBeVisible();
    const output = this.page.locator('select').filter({ has: this.page.locator('option', { hasText: 'CSV Data' }) });
    await output.selectOption({ label: 'CSV Data' });
    await this.page.locator('h5').filter({ hasText: 'Germplasm Details' }).locator('label').click();
    const source = this.page.locator('[id="Germplasm Details"]').getByText('GID', { exact: true });
    const selected = this.page.locator('[id="Selected Fields"]');
    const sourceBox = await source.boundingBox();
    const targetBox = await selected.boundingBox();
    if (!sourceBox || !targetBox) throw new Error('Export field or drop area is not visible');
    await this.page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
    await this.page.mouse.down();
    await this.page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 20 });
    await this.page.mouse.up();
    await expect(selected.getByText('GID', { exact: true })).toBeVisible();
  }

  async exportDownload() {
    await this.page.getByRole('button', { name: 'Export', exact: true }).click();
    const confirmation = this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: 'Confirmation' })
    });
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      confirmation.getByRole('button', { name: /Confirm/ }).click()
    ]);
    return download;
  }
}
