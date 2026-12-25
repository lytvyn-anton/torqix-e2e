import { $, driver } from '@wdio/globals';
import { isDeepStrictEqual } from 'node:util';
import { env } from '#config/env';
import { appIdFrom } from '#core/platform/app-id';
import { iosCrash } from '#core/platform/crash';
import type { PlatformDriver } from '#core/platform/types';

const appId = () => appIdFrom('bundleId');

interface Size {
  width: number;
  height: number;
}

let knownWindow: { sessionId: string; size: Size } | undefined;

/** The device window, read once per session. */
async function windowSize(): Promise<Size> {
  if (knownWindow?.sessionId !== driver.sessionId) {
    knownWindow = { sessionId: driver.sessionId, size: await driver.getWindowSize() };
  }
  return knownWindow.size;
}

function overlapsWindow(
  { x, y, width, height }: Size & { x: number; y: number },
  window: Size,
): boolean {
  return (
    width > 0 &&
    height > 0 &&
    x < window.width &&
    y < window.height &&
    x + width > 0 &&
    y + height > 0
  );
}

/**
 * Something that changes when the container scrolls: the frame of the content, the first child of
 * the scroll view (its indicators come after it). A container found by testID is often a plain view
 * around the scroll view. Without such a child it is the page source, which takes about 3 s to read
 * on a CI runner.
 */
async function scrollPosition(container: WebdriverIO.Element) {
  const isScrollView = (await container.getTagName()) === 'XCUIElementTypeScrollView';
  const content = await container.$(
    `-ios class chain:${isScrollView ? '' : '**/XCUIElementTypeScrollView/'}*[1]`,
  );
  if (!(await content.isExisting())) return driver.getPageSource();
  return driver.getElementRect(content.elementId);
}

/** The part of the window the iOS on-screen keyboard covers; undefined when it is not on screen. */
async function iosKeyboardRect(): Promise<(Size & { x: number; y: number }) | undefined> {
  const keyboard = await $('-ios class chain:**/XCUIElementTypeKeyboard');
  if (!(await keyboard.isExisting())) return undefined;
  // It can go between the two calls. With a hardware keyboard it exists below the window's edge.
  const rect = await driver.getElementRect(keyboard.elementId).catch(() => undefined);
  return rect && overlapsWindow(rect, await windowSize()) ? rect : undefined;
}

/** Limit for one request once the session is up. */
const COMMAND_TIMEOUT = 120_000;

/** Distance from the container's left edge of the tap that closes the keyboard: inside its margin. */
const KEYBOARD_DISMISS_INSET = 8;

/** Times `type` types a value before it gives up on the field taking it. */
const TYPE_ATTEMPTS = 3;

/**
 * Whether an iOS text field holds `expected`. A secure field reports one bullet per character, so
 * only its length can be compared. An empty field reports its placeholder, so empty is not checked.
 */
async function holds(field: WebdriverIO.Element, expected: string): Promise<boolean> {
  if (expected === '') return true;
  const actual = (await field.getAttribute('value')) ?? '';
  if ((await field.getTagName()) === 'XCUIElementTypeSecureTextField') {
    return actual.length === expected.length;
  }
  return actual === expected;
}

/**
 * Puts the on-screen keyboard away. It covers the lower half of the container, where a scroll
 * gesture starts, so the swipe landed on the keys and nothing moved. The number pad has no Done
 * key (`hideKeyboard` fails on it): tap the container's empty left margin, as a user would.
 */
async function dismissKeyboard(containerSelector: string, owner: string): Promise<boolean> {
  const keyboard = await iosKeyboardRect();
  if (!keyboard) return false;
  const container = await $(containerSelector);
  const { x, y, height } = await driver.getElementRect(container.elementId);
  await driver
    .action('pointer')
    .move({
      x: Math.round(x + KEYBOARD_DISMISS_INSET),
      y: Math.round((y + Math.min(y + height, keyboard.y)) / 2),
    })
    .down()
    .up()
    .perform();
  await driver.waitUntil(async () => !(await iosKeyboardRect()), {
    timeoutMsg: `The keyboard stayed open over ${owner}`,
  });
  return true;
}

// XCUITest drops characters now and then, even into a focused field with the keyboard up ("anton"
// arrived as "aton"), so a wrong email or password reached the backend. A busy simulator can also
// lose the tap that focuses the field. Read the field back and type again: setValue focuses the
// field if needed and clears it first.
async function type(field: WebdriverIO.Element, value: string, where: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    await field.setValue(value);
    if (await holds(field, value)) return;
    if (attempt === TYPE_ATTEMPTS) {
      // Lengths only: the value may be a password or the test account's email.
      throw new Error(
        `${where} did not take the typed text after ${TYPE_ATTEMPTS} attempts ` +
          `(${value.length} characters typed, ${(await field.getAttribute('value'))?.length ?? 0} in the field)`,
      );
    }
  }
}

/**
 * iOS AutoFill's "Save Password?" sheet, shown over Home after a sign-in once the app has an
 * application-identifier (any signed build). It is part of the app's own element tree. There is
 * no supported switch to turn it off on a simulator, so it is dismissed here. English labels: the
 * simulators run in English.
 */
const savePasswordNotNow =
  '-ios class chain:**/XCUIElementTypeSheet[`name == "Save Password?"`]/**/XCUIElementTypeButton[`name == "Not Now"`]';

/**
 * How long to wait for the sheet after Home is up. Usually a moment, but more than 5 s for the first
 * sign-in on a freshly booted simulator (every CI run).
 */
const SAVE_PASSWORD_WAIT = 20_000;

async function dismissSavePassword(): Promise<void> {
  const notNow = $(savePasswordNotNow);
  try {
    await notNow.waitForDisplayed({ timeout: SAVE_PASSWORD_WAIT });
  } catch {
    return; // Not offered this time (AutoFill off, or the password is saved already).
  }
  // A tap while the sheet is still sliding in does not land, so tap again until it is gone.
  await driver.waitUntil(
    async () => {
      if (!(await notNow.isDisplayed())) return true;
      await notNow.click().catch(() => undefined);
      return false;
    },
    { interval: 1_000, timeoutMsg: 'The "Save Password?" sheet stayed open' },
  );
}

/**
 * iOS simulator, XCUITest (`PLATFORM=ios`). Permission prompts are not accepted automatically:
 * `autoAcceptAlerts` would also accept the app's own confirmation dialogs.
 */
function capabilities(): WebdriverIO.Capabilities {
  return {
    platformName: 'iOS',
    'appium:automationName': 'XCUITest',
    'appium:deviceName': env.ios.deviceName,
    'appium:platformVersion': env.ios.platformVersion,
    'appium:app': env.appPath,
    'appium:bundleId': env.ios.bundleId,
    'appium:noReset': false,
    'appium:newCommandTimeout': 240,
    // A prebuilt WebDriverAgent (CI downloads one) is only installed. Without it the first session
    // builds it with xcodebuild, which takes minutes on a cold cache.
    ...(env.ios.prebuiltWdaPath && {
      'appium:usePreinstalledWDA': true,
      'appium:prebuiltWDAPath': env.ios.prebuiltWdaPath,
    }),
    // One start within the client's limit for a new session (`connectionRetryTimeout`), or the
    // client gives up first and starts a competing session.
    'appium:wdaLaunchTimeout': env.ios.prebuiltWdaPath ? 180_000 : 480_000,
    'appium:wdaStartupRetries': 1,
    // Shorter transitions in the app, to take load off the CI runner (the Android job turns animations
    // off too). Not locally: the setting stays on in the simulator after the run.
    ...(env.ci && { 'appium:reduceMotion': true }),
    // The iOS counterpart of logcatFilterSpecs above: unfiltered, XCTest's testmanagerd filled
    // Appium's 10,000-line buffer within one test, and even the app's own process logs ~4,000
    // system lines (RunningBoard, XCTest) per test. Keep React Native's log (JS errors, console)
    // and the app's errors and faults. Crash reports come separately (`crashlog`).
    'appium:iosSimulatorLogsPredicate':
      `process == ${JSON.stringify(env.ios.executable)} AND ` +
      `(subsystem == "com.facebook.react.log" OR messageType == error OR messageType == fault)`,
  };
}

export const ios: PlatformDriver = {
  accountVariable: 'E2E_IOS_USER_EMAIL',
  capabilities,
  // For starting a session only (see `setUpSession`): the first one installs the app, starts
  // WebDriverAgent and, without a prebuilt one, builds it.
  connectionRetryTimeout: 600_000,
  // The slowest tests take up to 180 s on the CI runner.
  testTimeout: 300_000,

  setUpSession() {
    // The client reads the limit for every request, and sends one that ran out again.
    driver.options.connectionRetryTimeout = COMMAND_TIMEOUT;
    return Promise.resolve();
  },

  byTestId: (id) => `~${id}`,
  byTestIdPattern: (pattern) => `-ios predicate string:name MATCHES ${JSON.stringify(pattern)}`,
  firstScrollable: '-ios class chain:**/XCUIElementTypeScrollView',
  testIdAttribute: 'name',
  // React Native's accessibility value: the role, then the state, as in "radio button, checked" or
  // "radio button, unchecked" (the same for a checkbox).
  checkedState: { attribute: 'value', on: /(^|, )checked$/ },

  // A touchable is one accessible unit: the texts inside it are not elements of their own, but parts
  // of its label, joined with ", ".
  async showsText(element, text) {
    const label = (await element.getAttribute('label')) ?? '';
    if (label.split(', ').includes(text)) return true;
    const isPart = [
      `label == ${JSON.stringify(text)}`,
      `label BEGINSWITH ${JSON.stringify(`${text}, `)}`,
      `label ENDSWITH ${JSON.stringify(`, ${text}`)}`,
      `label CONTAINS ${JSON.stringify(`, ${text}, `)}`,
    ].join(' OR ');
    return (await element.$$(`-ios predicate string:${isPart}`).length) > 0;
  },

  // XCUITest reports a non-accessible container (a screen root, a card, a sheet, a loading view) as
  // not visible even when it fills the screen, so it counts as displayed when it exists and its
  // frame overlaps the window.
  async isOnScreen(element) {
    if (!(await element.isExisting())) return false;
    // The element can go between the two calls (a screen being replaced).
    const rect = await driver.getElementRect(element.elementId).catch(() => undefined);
    return rect !== undefined && overlapsWindow(rect, await windowSize());
  },

  // XCUITest does not report whether the container moved, so its position before and after the
  // gesture is compared: unchanged means the end.
  async scroll(container, direction) {
    const before = await scrollPosition(container);
    await driver.execute('mobile: scroll', {
      elementId: container.elementId,
      direction,
      distance: 0.6,
    });
    return !isDeepStrictEqual(await scrollPosition(container), before);
  },

  dismissKeyboard,
  type,

  appId,
  async openLink(url) {
    await driver.execute('mobile: deepLink', { url, bundleId: appId() });
  },
  // Empties the app's data container. The Keychain lives outside it and keeps the session's
  // encryption key, but the encrypted session itself is in the container, so the app starts signed out.
  async clearApp() {
    await driver.execute('mobile: clearApp', { bundleId: appId() });
  },
  dismissSignInPrompt: dismissSavePassword,

  // The device's system log plus crash reports, which iOS keeps apart from it.
  logTypes: ['syslog', 'crashlog'],
  findCrash: (entries) => iosCrash(entries, appId()),
  videoExtension: 'mov',
  // XCTest's own recorder: XCUITest's `startRecordingScreen` needs ffmpeg on the host, which the
  // macOS CI runner does not have.
  async startRecording() {
    // codec 0 is H.264, which browsers play in the Allure report.
    await driver.execute('mobile: startXCTestScreenRecording', { codec: 0 });
  },
  async stopRecording() {
    const { payload } = await driver.execute<{ payload: string }, []>(
      'mobile: stopXCTestScreenRecording',
    );
    return payload;
  },
};
