const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const configPath = path.resolve(__dirname, '../src/playwright.config.ts');
const authConfigPath = path.resolve(__dirname, '../src/playwright.auth.config.ts');
const settingsPath = path.resolve(__dirname, '../src/support/constants/settings.ts');

function loadConfigs(browser, environment, loginUrl) {
  const originalBrowser = process.env.BMS_BROWSER;
  const originalEnvironment = process.env.BMS_ENV;
  const originalLoginUrl = process.env.BMS_LOGIN_URL;
  const originalLoader = require.extensions['.ts'];
  try {
    if (browser === undefined) delete process.env.BMS_BROWSER;
    else process.env.BMS_BROWSER = browser;
    process.env.BMS_ENV = environment ?? 'dev';
    if (loginUrl === null) delete process.env.BMS_LOGIN_URL;
    else process.env.BMS_LOGIN_URL = loginUrl ?? `https://bms-${process.env.BMS_ENV}.example/login`;
    require.extensions['.ts'] = (module, filename) => {
      const source = fs.readFileSync(filename, 'utf8');
      const compiled = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true }
      });
      module._compile(compiled.outputText, filename);
    };
    delete require.cache[configPath];
    delete require.cache[authConfigPath];
    delete require.cache[settingsPath];
    return {
      config: require(configPath).default,
      auth: require(authConfigPath).default,
      settings: require(settingsPath)
    };
  } finally {
    if (originalBrowser === undefined) delete process.env.BMS_BROWSER;
    else process.env.BMS_BROWSER = originalBrowser;
    if (originalEnvironment === undefined) delete process.env.BMS_ENV;
    else process.env.BMS_ENV = originalEnvironment;
    if (originalLoginUrl === undefined) delete process.env.BMS_LOGIN_URL;
    else process.env.BMS_LOGIN_URL = originalLoginUrl;
    if (originalLoader === undefined) delete require.extensions['.ts'];
    else require.extensions['.ts'] = originalLoader;
    delete require.cache[configPath];
    delete require.cache[authConfigPath];
    delete require.cache[settingsPath];
  }
}

for (const [browser, channel] of [[undefined, undefined], ['chromium', undefined], ['chrome', 'chrome']]) {
  test(`${browser ?? 'default'} selects the channel for tests, writes, and sign-in`, () => {
    const { config, auth } = loadConfigs(browser);
    for (const name of ['chromium', 'write']) {
      assert.equal(config.projects.find(project => project.name === name).use.channel, channel);
    }
    assert.equal(auth.projects[0].use.channel, channel);
    for (const name of ['firefox', 'webkit']) {
      assert.equal(config.projects.find(project => project.name === name).use.channel, undefined);
    }
  });
}

test('invalid browser selection fails explicitly', () => {
  assert.throws(() => loadConfigs('other'), /BMS_BROWSER must be either chromium or chrome/);
});

test('development, UAT, and Trial use separate saved browser sessions', () => {
  const devAuthFile = loadConfigs(undefined, 'dev').config.projects[0].use.storageState;
  const uatAuthFile = loadConfigs(undefined, 'uat').config.projects[0].use.storageState;
  const { config, settings } = loadConfigs(undefined, 'trial', null);
  const trialAuthFile = config.projects[0].use.storageState;
  assert.notEqual(devAuthFile, uatAuthFile);
  assert.notEqual(devAuthFile, trialAuthFile);
  assert.notEqual(uatAuthFile, trialAuthFile);
  assert.match(devAuthFile, /\.auth[\\/]dev[\\/]state\.json$/);
  assert.match(uatAuthFile, /\.auth[\\/]uat[\\/]state\.json$/);
  assert.match(trialAuthFile, /\.auth[\\/]trial[\\/]state\.json$/);
  assert.equal(settings.loginUrl, 'https://trial-as.ibp.services/ibpworkbench/main/app/#/login');
});
