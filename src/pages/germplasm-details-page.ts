import type { Page } from '@playwright/test';

export class GermplasmDetailsPage {
  constructor(private readonly page: Page) {}

  get dialog() {
    return this.page.getByRole('dialog');
  }

  get title() {
    return this.dialog.getByRole('heading', { name: /Germplasm Details:/ });
  }

  async openTab(name: 'Descriptors' | 'Pedigree' | 'Inventory') {
    await this.dialog.getByRole('link', { name, exact: true }).click();
  }

  get inventory() {
    return this.dialog.locator('iframe').contentFrame();
  }

  get graph() {
    return this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: 'Pedigree Graph' })
    });
  }

  async openGraph() {
    await this.dialog.getByRole('button', { name: 'View Pedigree Graph' }).click();
  }
}
