import type { Page } from '@playwright/test';

export async function dismissUpgradeNotification(page: Page) {
  const notification = page.getByRole('dialog').filter({
    has: page.getByRole('heading', { name: 'Upgrade Notification' })
  });
  await page.addLocatorHandler(notification, async dialog => {
    await dialog.getByRole('button', { name: 'Ok', exact: true }).click();
  });
}
