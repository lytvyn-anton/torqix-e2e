import 'dotenv/config';
import qaseModule, { afterRunHook, beforeRunHook } from 'wdio-qase-reporter';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// The shell profile exports the token as QASE_API_TOKEN; the reporter reads
// QASE_TESTOPS_API_TOKEN. Accept either.
process.env.QASE_TESTOPS_API_TOKEN ??= process.env.QASE_API_TOKEN;

// wdio-qase-reporter is CommonJS: under ESM the default import is the whole
// module object, with the reporter class on `.default`.
const WDIOQaseReporter = (qaseModule as unknown as { default?: typeof qaseModule }).default ?? qaseModule;

// The APK is the only thing this repo knows about the app. Its location comes
// from the environment so no machine-specific path is ever committed.
const appPath = process.env.APP_PATH;
if (!appPath) {
  throw new Error('APP_PATH is not set. Copy .env.example to .env and point it at a built .apk.');
}
const absoluteAppPath = resolve(appPath);
if (!existsSync(absoluteAppPath)) {
  throw new Error(`APP_PATH does not exist: ${absoluteAppPath}`);
}

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./test/specs/**/*.e2e.ts'],

  // One device, one spec at a time: an emulator cannot run sessions in parallel.
  maxInstances: 1,

  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': process.env.ANDROID_DEVICE_NAME ?? 'Android Emulator',
      // Appium installs the APK and launches its default activity, so the
      // package name does not have to be hard-coded here.
      'appium:app': absoluteAppPath,
      // Fresh install state for every session keeps specs independent.
      'appium:noReset': false,
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 240,
    },
  ],

  // The service starts and stops a local Appium server around the run, so
  // `npm test` is the only command needed once the emulator is up.
  services: [
    [
      'appium',
      {
        args: { address: '127.0.0.1', port: 4723 },
        logPath: './logs',
      },
    ],
  ],
  hostname: '127.0.0.1',
  port: 4723,
  path: '/',

  framework: 'mocha',
  mochaOpts: {
    ui: 'bdd',
    // First launch of a freshly installed React Native app is slow.
    timeout: 120_000,
  },

  // Results go to Qase only when QASE_MODE=testops (see README, "Qase").
  // Settings live in qase.config.json and QASE_* variables; the token is
  // never committed. The hooks create/complete the single run shared by workers.
  reporters: [
    'spec',
    [
      WDIOQaseReporter,
      { disableWebdriverStepsReporting: true, disableWebdriverScreenshotsReporting: false },
    ],
  ],
  onPrepare: async () => {
    await beforeRunHook();
  },
  onComplete: async () => {
    await afterRunHook();
  },
  logLevel: 'info',
  outputDir: './logs',
  waitforTimeout: 15_000,
  connectionRetryCount: 2,
};
