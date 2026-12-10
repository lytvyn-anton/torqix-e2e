import { appendFile, mkdir, rm, writeFile } from 'node:fs/promises';
import qaseModule, { afterRunHook, beforeRunHook } from 'wdio-qase-reporter';
import { env } from '#config/env';

process.env.QASE_TESTOPS_API_TOKEN ??= process.env.QASE_API_TOKEN;

// CommonJS module: under ESM the reporter class sits on `.default`.
const QaseReporter = (qaseModule as unknown as { default?: typeof qaseModule }).default ?? qaseModule;

const artifactsDir = './logs/artifacts';
// One JSON line per finished test ({"passed": boolean}); CI sums them for the commit status and job summary.
const resultsFile = './logs/results.ndjson';
// Keep screenshots and screen recordings for passing tests too (CI input `debug_artifacts`).
const keepAll = process.env.DEBUG_ARTIFACTS === 'true';

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./test/specs/**/*.e2e.ts'],
  // Run one with `wdio run wdio.conf.ts --suite <name>`; no --suite runs every spec.
  // Single source of suite names: `npm run check` compares them with the `suite` options in
  // .github/workflows/e2e.yml, so add a new suite in both places.
  suites: {
    smoke: ['./test/specs/smoke.e2e.ts'],
    auth: ['./test/specs/auth.e2e.ts'],
    profile: ['./test/specs/profile.e2e.ts'],
  },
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

  onPrepare: async () => {
    await mkdir('./logs', { recursive: true });
    await rm(resultsFile, { force: true });
    return beforeRunHook();
  },
  onComplete: () => afterRunHook(),

  before: async () => {
    // Before every command UiAutomator2 waits up to 10 s for the app to go idle. Screens with a
    // running animation never do, so each tap cost 10 s and one scroll gesture minutes.
    // Every wait in this suite is on a condition, so the idle wait is not needed.
    if (driver.isAndroid) await driver.updateSettings({ waitForIdleTimeout: 0 });
  },

  beforeTest: async () => {
    await browser.startRecordingScreen();
  },

  afterTest: async (test, _context, { passed }) => {
    await appendFile(resultsFile, `${JSON.stringify({ passed })}\n`);
    const video = await browser.stopRecordingScreen();
    if (passed && !keepAll) return;
    await mkdir(artifactsDir, { recursive: true });
    const name = `${passed ? 'passed' : 'failed'}_${test.parent} ${test.title}`.replace(/[^\w-]+/g, '_').slice(0, 120);
    await browser.saveScreenshot(`${artifactsDir}/${name}.png`);
    await writeFile(`${artifactsDir}/${name}.mp4`, video, 'base64');
  },

  // Quieter in CI: the run's console log is public, and info level echoes every command's arguments.
  logLevel: env.ci ? 'warn' : 'info',
  outputDir: './logs',
  waitforTimeout: 15_000,
  connectionRetryCount: 2,
};
