import type { Page } from '@playwright/test';

export async function addSearchFilter(page: Page, label: string) {
  await page.getByRole('combobox', { name: 'Search by' }).selectOption({ label });
  await page.getByRole('button', { name: '+', exact: true }).click();
}

export async function registerFeedbackDialogHandler(page: Page) {
  await page.addLocatorHandler(
    page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Feedback' }) }),
    async dialog => { await dialog.getByRole('button', { name: 'Ok', exact: true }).click(); }
  );
}
