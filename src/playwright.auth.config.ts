import { defineConfig, devices } from '@playwright/test';
import config, { chromiumChannel } from './playwright.config';

export default defineConfig({
  ...config,
  projects: [
    { name: 'setup', testMatch: '**/*.setup.ts', use: { ...devices['Desktop Chrome'], channel: chromiumChannel, trace: 'off' } }
  ]
});
