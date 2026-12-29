import { test as base, expect } from '@playwright/test';
import { access } from 'node:fs/promises';
import { authFile } from './constants/settings';

export const test = base.extend<{ authenticatedSession: void; bmsApiResponses: void }>({
  authenticatedSession: [async ({}, use) => {
    try {
      await access(authFile);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error('No saved BMS session found. Run "npm run auth" before running tests.');
      }
      throw error;
    }
    await use();
  }, { auto: true }],
  bmsApiResponses: [async ({ page }, use) => {
    const failures: string[] = [];
    page.on('response', response => {
      const url = new URL(response.url());
      if (!url.pathname.includes('/bmsapi/')) {
        return;
      }
        if (!response.ok()) {
          failures.push(`${response.request().method()} ${url.pathname} returned HTTP ${response.status()}.`);
        }
    });

    await use();
    expect(failures, 'BMS API responses should succeed.').toEqual([]);
  }, { auto: true }]
});

export { expect };
