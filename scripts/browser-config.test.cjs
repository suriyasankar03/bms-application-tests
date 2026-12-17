const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const configPath = path.resolve(__dirname, '../src/playwright.config.ts');
const authConfigPath = path.resolve(__dirname, '../src/playwright.auth.config.ts');

function loadConfigs(browser) {
  const originalBrowser = process.env.BMS_BROWSER;
  const originalLoader = require.extensions['.ts'];
  try {
    if (browser === undefined) delete process.env.BMS_BROWSER;
    else process.env.BMS_BROWSER = browser;
    require.extensions['.ts'] = (module, filename) => {
      const source = fs.readFileSync(filename, 'utf8');
      const compiled = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true }
      });
      module._compile(compiled.outputText, filename);
    };
    delete require.cache[configPath];
    delete require.cache[authConfigPath];
    return {
      config: require(configPath).default,
      auth: require(authConfigPath).default
    };
  } finally {
    if (originalBrowser === undefined) delete process.env.BMS_BROWSER;
    else process.env.BMS_BROWSER = originalBrowser;
    if (originalLoader === undefined) delete require.extensions['.ts'];
    else require.extensions['.ts'] = originalLoader;
    delete require.cache[configPath];
    delete require.cache[authConfigPath];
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
