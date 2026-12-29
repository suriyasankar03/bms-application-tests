import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import { authFile } from './support/constants/settings';

const browser = process.env.BMS_BROWSER ?? 'chromium';
if (browser !== 'chromium' && browser !== 'chrome') {
  throw new Error('BMS_BROWSER must be either chromium or chrome.');
}
export const chromiumChannel = browser === 'chrome' ? 'chrome' : undefined;

const proxyServer = process.env.BMS_PROXY_SERVER;
const proxyUsername = process.env.BMS_PROXY_USERNAME;
const proxyPassword = process.env.BMS_PROXY_PASSWORD;
const proxyBypass = process.env.BMS_PROXY_BYPASS;

if (!proxyServer && (proxyUsername || proxyPassword || proxyBypass)) {
  throw new Error('Set BMS_PROXY_SERVER when configuring browser proxy credentials or bypass.');
}
if (Boolean(proxyUsername) !== Boolean(proxyPassword)) {
  throw new Error('Set both BMS_PROXY_USERNAME and BMS_PROXY_PASSWORD for an authenticated proxy.');
}

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 20_000 },
  workers: 1,
  reporter: 'list',
  outputDir: path.resolve(__dirname, '../test-results'),
  use: {
    headless: false,
    trace: 'retain-on-failure',
    launchOptions: {
      proxy: proxyServer ? {
        server: proxyServer,
        bypass: proxyBypass,
        username: proxyUsername,
        password: proxyPassword
      } : undefined
    }
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: ['**/*.setup.ts', '**/*.write.spec.ts'],
      use: { ...devices['Desktop Chrome'], channel: chromiumChannel, storageState: authFile }
    },
    {
      name: 'firefox',
      testIgnore: ['**/*.setup.ts', '**/*.write.spec.ts'],
      use: { ...devices['Desktop Firefox'], storageState: authFile }
    },
    {
      name: 'webkit',
      testIgnore: ['**/*.setup.ts', '**/*.write.spec.ts'],
      use: { ...devices['Desktop Safari'], storageState: authFile }
    },
    {
      name: 'write',
      testMatch: '**/*.write.spec.ts',
      use: { ...devices['Desktop Chrome'], channel: chromiumChannel, storageState: authFile }
    }
  ]
});
