const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const [environment, action, ...args] = process.argv.slice(2);
if (!['dev', 'uat', 'trial'].includes(environment)) {
  throw new Error('Choose an environment: dev, uat, or trial.');
}
if (!['test', 'auth'].includes(action)) {
  throw new Error('Choose a command: test or auth.');
}

const envFile = path.resolve(__dirname, `../.env.${environment}`);
if (environment === 'uat' && !fs.existsSync(envFile)) {
  throw new Error('Create .env.uat from .env.uat.example and set BMS_LOGIN_URL before running UAT commands.');
}

const childEnv = { ...process.env, BMS_ENV: environment };
for (const key of Object.keys(childEnv)) {
  if (key.startsWith('BMS_') && key !== 'BMS_BROWSER') {
    delete childEnv[key];
  }
}
childEnv.BMS_ENV = environment;

const nodeArgs = [];
if (fs.existsSync(envFile)) {
  nodeArgs.push(`--env-file=${envFile}`);
}

if (action === 'test') {
  nodeArgs.push(path.resolve(__dirname, 'run-tests.cjs'), ...args);
} else {
  nodeArgs.push(
    require.resolve('@playwright/test/cli'),
    'test',
    '--config=src/playwright.auth.config.ts',
    '--headed',
    ...args
  );
}

const result = spawnSync(process.execPath, nodeArgs, {
  stdio: 'inherit',
  env: childEnv
});

if (result.error) {
  throw result.error;
}
if (result.signal) {
  process.kill(process.pid, result.signal);
} else {
  process.exitCode = result.status;
}
