import { mkdir } from 'node:fs/promises';
import qaseModule, { afterRunHook, beforeRunHook } from 'wdio-qase-reporter';
import { env } from '#config/env';

process.env.QASE_TESTOPS_API_TOKEN ??= process.env.QASE_API_TOKEN;

// CommonJS module: under ESM the reporter class sits on `.default`.
const QaseReporter = (qaseModule as unknown as { default?: typeof qaseModule }).default ?? qaseModule;

const screenshotsDir = './logs/screenshots';

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./test/specs/**/*.e2e.ts'],
  maxInstances: 1,

  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': env.deviceName,
      'appium:app': env.appPath,
      'appium:noReset': false,
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 240,
    },
  ],

  services: [['appium', { args: { address: '127.0.0.1', port: 4723 }, logPath: './logs' }]],
  hostname: '127.0.0.1',
  port: 4723,
  path: '/',

  framework: 'mocha',
  mochaOpts: {
    ui: 'bdd',
    timeout: 120_000,
    forbidOnly: env.ci,
  },

  reporters: [
    'spec',
    [QaseReporter, { disableWebdriverStepsReporting: true, disableWebdriverScreenshotsReporting: false }],
  ],

  onPrepare: () => beforeRunHook(),
  onComplete: () => afterRunHook(),

  afterTest: async (test, _context, { passed }) => {
    if (passed) return;
    await mkdir(screenshotsDir, { recursive: true });
    const name = `${test.parent} ${test.title}`.replace(/[^\w-]+/g, '_').slice(0, 120);
    await browser.saveScreenshot(`${screenshotsDir}/${name}.png`);
  },

  // Quieter in CI: the run's console log is public, and info level echoes every command's arguments.
  logLevel: env.ci ? 'warn' : 'info',
  outputDir: './logs',
  waitforTimeout: 15_000,
  connectionRetryCount: 2,
};
