const { spawnSync } = require('node:child_process');

const args = process.argv.slice(2);
const ui = process.env.npm_config_ui === 'true' || args.includes('--ui');
const options = ui
  ? (args.includes('--ui') ? [] : ['--ui'])
  : ['--project=chromium', '--headed'];

const result = spawnSync(process.execPath, [
  require.resolve('@playwright/test/cli'),
  'test',
  '--config=src/playwright.config.ts',
  ...options,
  ...args
], { stdio: 'inherit' });

if (result.error) {
  throw result.error;
}
if (result.signal) {
  process.kill(process.pid, result.signal);
} else {
  process.exitCode = result.status;
}
