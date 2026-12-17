import { test as base, expect } from '@playwright/test';
import { access } from 'node:fs/promises';
import { authFile } from './constants/settings';

export const test = base.extend<{ authenticatedSession: void }>({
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
  }, { auto: true }]
});

export { expect };
