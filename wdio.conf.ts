import { mkdir, rm, writeFile } from 'node:fs/promises';
import { addAttachment, addTestId } from '@wdio/allure-reporter';
import qaseModule, { afterRunHook, beforeRunHook } from 'wdio-qase-reporter';
import { env } from '#config/env';
import { suites } from '#config/suites';
import { platform } from '#core/platform/index';
import { logPlannedTests, logSpecFile, SessionErrorReporter, specFilesLog } from '#core/spec-files';

process.env.QASE_TESTOPS_API_TOKEN ??= process.env.QASE_API_TOKEN;
// One Qase run per platform; the fixed title in qase.config.json would say "Android" for iOS too.
process.env.QASE_TESTOPS_RUN_TITLE ??= `Torqix E2E (${env.platform})`;

// CommonJS module: under ESM the reporter class sits on `.default`.
const QaseReporter =
  (qaseModule as unknown as { default?: typeof qaseModule }).default ?? qaseModule;

const artifactsDir = './logs/artifacts';
// Raw Allure results: the source of both the visual report (allurerc.mjs) and the public CI summary
// (scripts/report-summary.ts).
const allureResultsDir = './logs/allure-results';
// Keep screenshots and screen recordings for passing tests too (CI input `debug_artifacts`).
const keepAll = process.env.DEBUG_ARTIFACTS === 'true';
// A failed test runs again up to this many times, together with its beforeEach hooks; one that passes
// on a retry is reported as flaky. Mocha does not retry a failed hook: it drops the rest of the suite. Default: 1 in CI, 0 locally.
const retries = Number(process.env.E2E_RETRIES ?? (env.ci ? 1 : 0));
// `qase(12, 'Title')` turns a title into `Title (Qase ID: 12)`.
const qaseIdsPattern = /\(Qase ID: ([\d,]+)\)$/;

// Values of `queryAppState`: anything below 4 means the app was not on screen when the test failed.
const appStates = [
  'not installed',
  'not running',
  'running in background (suspended)',
  'running in background',
  'running in foreground',
];

type LogEntry = { timestamp: number; level: string; message: string };

/**
 * What the device itself says about a failed test: whether the app was still on screen, and the
 * device logs since they were last read (when the last test started). A test that waits for something the app never shows can't
 * tell a slow backend from a crashed app without this.
 */
async function deviceDiagnostics(): Promise<string> {
  const state = await driver
    .queryAppState(platform().appId())
    .catch(
      (error: unknown) => `unknown (${error instanceof Error ? error.message : String(error)})`,
    );
  const report = [
    `App state: ${typeof state === 'number' ? (appStates[state] ?? String(state)) : state}`,
  ];
  for (const type of platform().logTypes) {
    const entries = (await driver.getLogs(type).catch(() => [])) as LogEntry[];
    report.push('', `${type} since the last test started (${entries.length} lines):`);
    for (const { timestamp, level, message } of entries) {
      report.push(`${new Date(timestamp).toISOString()} ${level} ${message}`);
    }
  }
  return report.join('\n');
}

/** Saves what the device shows and says right now, to the artifacts folder and the Allure report. */
async function captureState(name: string): Promise<void> {
  await mkdir(artifactsDir, { recursive: true });
  const screenshot = await browser.saveScreenshot(`${artifactsDir}/${name}.png`);
  await addAttachment('Screenshot', screenshot, 'image/png');
  const diagnostics = await deviceDiagnostics();
  await writeFile(`${artifactsDir}/${name}.device.txt`, diagnostics);
  await addAttachment('App state and device logs', diagnostics, 'text/plain');
}

async function saveRecording(name: string, video: unknown): Promise<void> {
  if (typeof video !== 'string') throw video;
  const recording = Buffer.from(video, 'base64');
  await writeFile(`${artifactsDir}/${name}.${platform().videoExtension}`, recording);
  // Also for the .mov: same container family, and browsers refuse to play `video/quicktime`.
  await addAttachment('Screen recording', recording, 'video/mp4');
}

/** A capture that failed is itself evidence: it goes into the report as a note. */
async function addFailedCapture(reason: unknown): Promise<void> {
  const message = reason instanceof Error ? reason.message : String(reason);
  await addAttachment('Capture failed', message, 'text/plain');
}

function fileName(
  passed: boolean,
  test: { parent: string; title: string },
  attempt: number,
): string {
  const prefix = `${passed ? 'passed' : 'failed'}${attempt > 0 ? `_retry${attempt}` : ''}`;
  return `${prefix}_${test.parent} ${test.title}`.replace(/[^\w-]+/g, '_').slice(0, 120);
}

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./test/specs/**/*.e2e.ts'],
  suites,
  maxInstances: 1,

  capabilities: [platform().capabilities()],

  services: [['appium', { args: { address: '127.0.0.1', port: 4723 }, logPath: './logs' }]],
  hostname: '127.0.0.1',
  port: 4723,
  path: '/',

  framework: 'mocha',
  mochaOpts: {
    ui: 'bdd',
    // Per test, hooks apart. Profile 13 (save, sign out, sign in, check every field) takes 60-105 s on
    // the emulator, so 120 s left no headroom.
    timeout: 180_000,
    forbidOnly: env.ci,
    retries,
  },

  reporters: [
    // The CI log is public: `dot` prints no failure stacks (they are in the encrypted report and
    // the cleaned job summary).
    env.ci ? 'dot' : 'spec',
    [SessionErrorReporter, {}],
    [
      QaseReporter,
      { disableWebdriverStepsReporting: true, disableWebdriverScreenshotsReporting: false },
    ],
    [
      'allure',
      {
        outputDir: allureResultsDir,
        // WebDriver steps would carry typed text (passwords) as step parameters.
        disableWebdriverStepsReporting: true,
        // Screenshots are attached once, by afterTest, next to the screen recording.
        disableWebdriverScreenshotsReporting: true,
        tmsLinkTemplate: 'https://app.qase.io/case/TQX-{}',
      },
    ],
  ],

  onPrepare: async () => {
    await mkdir('./logs', { recursive: true });
    await rm(allureResultsDir, { recursive: true, force: true });
    await rm(specFilesLog, { force: true });
    return beforeRunHook();
  },
  // Runs in the launcher, so it also sees a spec file whose worker crashed.
  onWorkerEnd: (cid, exitCode, specs) => {
    logSpecFile({ cid, exitCode, specs });
  },
  onComplete: () => afterRunHook(),

  before: () => platform().setUpSession(),

  beforeHook: (_test, context: Mocha.Context) => {
    logPlannedTests(context);
  },

  // A failed hook has no afterTest, so without this it would leave no trace of what the app did.
  afterHook: async (test, _context, { passed }) => {
    if (!passed) await captureState(fileName(false, test, 0));
  },

  beforeTest: async (test, context: Mocha.Context) => {
    logPlannedTests(context);
    // Links the test to its Qase case(s) in the Allure report.
    for (const id of test.title.match(qaseIdsPattern)?.[1]?.split(',') ?? []) await addTestId(id);
    await platform().startRecording();
    // `getLogs` returns only what came since its last call: drain it so a failure shows this test's lines.
    for (const type of platform().logTypes) await driver.getLogs(type).catch(() => []);
  },

  afterTest: async (test, _context, { passed, retries: attempt }) => {
    // Each artifact on its own: a recording that cannot be read must not cost the screenshot and logs.
    const video = await platform()
      .stopRecording()
      .catch((error: unknown) => error);
    if (passed && !keepAll) return;
    await mkdir(artifactsDir, { recursive: true });
    const name = fileName(passed, test, attempt.attempts);
    const results = await Promise.allSettled([saveRecording(name, video), captureState(name)]);
    for (const result of results) {
      if (result.status === 'rejected') await addFailedCapture(result.reason);
    }
  },

  // Quieter in CI: the run's console log is public, and info level echoes every command's arguments.
  logLevel: env.ci ? 'warn' : 'info',
  // The e2e session link carries a refresh token; WebdriverIO logs command arguments.
  maskingPatterns: '/token=([^&"\\s]+)/',
  outputDir: './logs',
  waitforTimeout: 15_000,
  connectionRetryCount: 2,
  connectionRetryTimeout: platform().connectionRetryTimeout,
};
