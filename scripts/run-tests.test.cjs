const { test } = require('node:test');
const assert = require('node:assert/strict');
const childProcess = require('node:child_process');

function launcherArgs(ui, args) {
  const originalSpawn = childProcess.spawnSync;
  const originalArgv = process.argv;
  const originalUi = process.env.npm_config_ui;
  const originalExitCode = process.exitCode;
  let command;
  try {
    process.argv = ['node', 'run-tests.cjs', ...args];
    if (ui === undefined) delete process.env.npm_config_ui;
    else process.env.npm_config_ui = ui;
    childProcess.spawnSync = (executable, argv) => {
      command = [executable, ...argv];
      return { status: 0, signal: null };
    };
    delete require.cache[require.resolve('./run-tests.cjs')];
    require('./run-tests.cjs');
    return command.slice(2);
  } finally {
    childProcess.spawnSync = originalSpawn;
    process.argv = originalArgv;
    if (originalUi === undefined) delete process.env.npm_config_ui;
    else process.env.npm_config_ui = originalUi;
    process.exitCode = originalExitCode;
  }
}

test('default run remains headed Chromium and forwards options', () => {
  assert.deepEqual(launcherArgs(undefined, ['--grep', 'example']), [
    'test', '--config=src/playwright.config.ts', '--project=chromium', '--headed', '--grep', 'example'
  ]);
});

test('npm UI option launches Playwright UI', () => {
  assert.deepEqual(launcherArgs('true', []), [
    'test', '--config=src/playwright.config.ts', '--ui'
  ]);
});

test('forwarded UI option is passed once with other options', () => {
  assert.deepEqual(launcherArgs(undefined, ['--ui', '--project=firefox']), [
    'test', '--config=src/playwright.config.ts', '--ui', '--project=firefox'
  ]);
});
