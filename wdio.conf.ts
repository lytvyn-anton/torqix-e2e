import { mkdir, rm, writeFile } from 'node:fs/promises';
import { loadavg } from 'node:os';
import { addAttachment, addTestId } from '@wdio/allure-reporter';
import qaseModule, { afterRunHook, beforeRunHook } from 'wdio-qase-reporter';
import { env } from '#config/env';
import { waitForQuietHost } from '#core/host';
import { logPlannedTests, logSpecFile, SessionErrorReporter, specFilesLog } from '#core/spec-files';
import { appId } from '#flows/app.flow';

process.env.QASE_TESTOPS_API_TOKEN ??= process.env.QASE_API_TOKEN;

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

/**
 * Device logs read on a failure. Android: logcat (a crash leaves its stack trace there). iOS: the
 * device's system log plus crash reports, which iOS keeps apart from it.
 */
function deviceLogTypes(): string[] {
  return driver.isIOS ? ['syslog', 'crashlog'] : ['logcat'];
}

/**
 * Screen recording of one test. iOS: XCTest's own recorder, because XCUITest's
 * `startRecordingScreen` needs ffmpeg on the host, which the macOS CI runner does not have.
 */
async function startRecording(): Promise<void> {
  if (driver.isIOS) {
    // codec 0 is H.264, which browsers play in the Allure report.
    await driver.execute('mobile: startXCTestScreenRecording', { codec: 0 });
  } else {
    await driver.startRecordingScreen();
  }
}

/** Stops the recording; returns the video as base64. */
async function stopRecording(): Promise<string> {
  if (!driver.isIOS) return driver.stopRecordingScreen();
  const { payload } = await driver.execute<{ payload: string }, []>(
    'mobile: stopXCTestScreenRecording',
  );
  return payload;
}

type LogEntry = { timestamp: number; level: string; message: string };

/**
 * What the device itself says about a failed test: whether the app was still on screen, and the
 * device logs since they were last read (when the last test started). A test that waits for something the app never shows can't
 * tell a slow backend from a crashed app without this.
 */
async function deviceDiagnostics(): Promise<string> {
  const state = await driver
    .queryAppState(appId())
    .catch(
      (error: unknown) => `unknown (${error instanceof Error ? error.message : String(error)})`,
    );
  const report = [
    `App state: ${typeof state === 'number' ? (appStates[state] ?? String(state)) : state}`,
  ];
  for (const type of deviceLogTypes()) {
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

function fileName(
  passed: boolean,
  test: { parent: string; title: string },
  attempt: number,
): string {
  const prefix = `${passed ? 'passed' : 'failed'}${attempt > 0 ? `_retry${attempt}` : ''}`;
  return `${prefix}_${test.parent} ${test.title}`.replace(/[^\w-]+/g, '_').slice(0, 120);
}

/** Android emulator, UiAutomator2. The default platform. */
function androidCapabilities(): WebdriverIO.Capabilities {
  return {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': env.deviceName,
    'appium:app': env.appPath,
    'appium:noReset': false,
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 240,
    // A command on an element that has left the screen (a loading view, a replaced screen) makes the
    // driver look for it again for this long before it reports it stale: 10 s by default, which ate
    // the whole 15 s budget of a wait for the next screen. Stale must mean gone, at once.
    'appium:settings': { waitForSelectorTimeout: 0 },
    // Appium keeps only the last 10,000 logcat lines, and the google_apis emulator writes ~400 a
    // second, almost all from Google services: a test's first seconds were already gone by its
    // end. Keep only what explains a failure: Java and native crashes (AndroidRuntime, DEBUG,
    // libc), processes dying or not responding (ActivityManager), memory kills (lowmemorykiller),
    // and React Native's own logs. The driver requires an array; WebdriverIO's type says string.
    'appium:logcatFilterSpecs': [
      'AndroidRuntime:V',
      'DEBUG:V',
      'libc:W',
      'ActivityManager:I',
      'lowmemorykiller:I',
      'ReactNativeJS:V',
      'ReactNative:V',
      '*:S',
    ] as unknown as string,
  };
}

/**
 * iOS simulator, XCUITest (`PLATFORM=ios`). Permission prompts are not accepted automatically:
 * `autoAcceptAlerts` would also accept the app's own confirmation dialogs.
 */
function iosCapabilities(): WebdriverIO.Capabilities {
  return {
    platformName: 'iOS',
    'appium:automationName': 'XCUITest',
    'appium:deviceName': env.ios.deviceName,
    'appium:platformVersion': env.ios.platformVersion,
    'appium:app': env.appPath,
    'appium:bundleId': env.ios.bundleId,
    'appium:noReset': false,
    'appium:newCommandTimeout': 240,
    // A CI runner needs longer than the default 120 s for the first boot. When it ran out, the
    // session failed and the next one started over.
    'appium:simulatorStartupTimeout': 300_000,
    // A prebuilt WebDriverAgent (CI downloads one) is only installed. Without it the first session
    // builds it with xcodebuild, which takes minutes on a cold cache.
    ...(env.ios.prebuiltWdaPath && {
      'appium:usePreinstalledWDA': true,
      'appium:prebuiltWDAPath': env.ios.prebuiltWdaPath,
    }),
    'appium:wdaLaunchTimeout': 360_000,
    // The iOS counterpart of logcatFilterSpecs above: unfiltered, XCTest's testmanagerd filled
    // Appium's 10,000-line buffer within one test, and even the app's own process logs ~4,000
    // system lines (RunningBoard, XCTest) per test. Keep React Native's log (JS errors, console)
    // and the app's errors and faults. Crash reports come separately (`crashlog`).
    'appium:iosSimulatorLogsPredicate':
      `process == ${JSON.stringify(env.ios.executable)} AND ` +
      `(subsystem == "com.facebook.react.log" OR messageType == error OR messageType == fault)`,
  };
}

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./test/specs/**/*.e2e.ts'],
  // Run one with `wdio run wdio.conf.ts --suite <name>`; no --suite runs every spec.
  // Single source of suite names: `npm run check` compares them with the `suite` options in
  // .github/workflows/e2e.yml, so add a new suite in both places.
  suites: {
    smoke: ['./test/specs/smoke.e2e.ts'],
    // Qase 4 (sign in) lives in the smoke spec, so that a full run does not repeat it.
    auth: ['./test/specs/smoke.e2e.ts', './test/specs/auth.e2e.ts'],
    profile: ['./test/specs/profile.e2e.ts'],
  },
  maxInstances: 1,

  capabilities: [env.platform === 'ios' ? iosCapabilities() : androidCapabilities()],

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
    'spec',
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

  before: async () => {
    // Before every command UiAutomator2 waits up to 10 s for the app to go idle. Screens with a
    // running animation never do, so each tap cost 10 s and one scroll gesture minutes.
    // Every wait in this suite is on a condition, so the idle wait is not needed.
    if (driver.isAndroid) await driver.updateSettings({ waitForIdleTimeout: 0 });
    // WebDriverAgent focuses a field by itself, but by default types without waiting for the keyboard.
    if (driver.isIOS) await driver.updateSettings({ keyboardWaitTimeout: 5 });
    // Only the run's first session boots the simulator ("0-0" is the first worker).
    if (env.ci && driver.isIOS && process.env.WDIO_WORKER_ID === '0-0') await waitForQuietHost();
    if (env.ci && driver.isIOS)
      console.log(`Host load at the first test: ${loadavg()[0]?.toFixed(1)}`);
  },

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
    await startRecording();
    // `getLogs` returns only what came since its last call: drain it so a failure shows this test's lines.
    for (const type of deviceLogTypes()) await driver.getLogs(type).catch(() => []);
  },

  afterTest: async (test, _context, { passed, retries: attempt }) => {
    const video = await stopRecording();
    if (passed && !keepAll) return;
    await mkdir(artifactsDir, { recursive: true });
    const name = fileName(passed, test, attempt.attempts);
    const recording = Buffer.from(video, 'base64');
    await writeFile(`${artifactsDir}/${name}.${driver.isIOS ? 'mov' : 'mp4'}`, recording);
    // Also for the .mov: same container family, and browsers refuse to play `video/quicktime`.
    await addAttachment('Screen recording', recording, 'video/mp4');
    await captureState(name);
  },

  // Quieter in CI: the run's console log is public, and info level echoes every command's arguments.
  logLevel: env.ci ? 'warn' : 'info',
  outputDir: './logs',
  waitforTimeout: 15_000,
  connectionRetryCount: 2,
  // iOS: the first session also boots the simulator (112 s or more on a CI runner) and, without a
  // prebuilt one, builds WebDriverAgent. With the default 120 s the client gave up and started
  // competing sessions.
  connectionRetryTimeout: env.platform === 'ios' ? 600_000 : 120_000,
};
