import { driver } from '@wdio/globals';
import { env } from '#config/env';
import { appIdFrom } from '#core/platform/app-id';
import { androidCrash } from '#core/platform/crash';
import type { PlatformDriver } from '#core/platform/types';

const uiSelector = 'new UiSelector()';

const appId = () => appIdFrom('appPackage');

/** A WebDriver "stale element reference": the element left the screen after it was found. */
function goneIfStale(error: unknown): false {
  if (error instanceof Error && error.name === 'stale element reference') return false;
  throw error;
}

/** Android emulator, UiAutomator2. The default platform. */
function capabilities(): WebdriverIO.Capabilities {
  return {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': env.deviceName,
    'appium:app': env.appPath,
    'appium:noReset': false,
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 240,
    // A command on an element that has left the screen (a loading view, a replaced screen) makes the
    // driver look for it again for this long before it reports it stale: 10 s by default, most
    // of the 15 s a wait for the next screen has. Stale must mean gone, at once.
    'appium:settings': { waitForSelectorTimeout: 0 },
    // Appium keeps only the last 10,000 logcat lines, and the google_apis emulator writes ~400 a
    // second, almost all from Google services, so the first seconds of a test would be gone by its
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

const byText = (text: string) => `android=${uiSelector}.text(${JSON.stringify(text)})`;

export const android: PlatformDriver = {
  accountVariable: 'E2E_ANDROID_USER_EMAIL',
  capabilities,
  connectionRetryTimeout: 120_000,
  // Profile 13 (save, sign out, sign in, check every field) takes 60-105 s on the emulator.
  testTimeout: 180_000,

  async setUpSession() {
    // Before every command UiAutomator2 waits up to 10 s for the app to go idle. Screens with a
    // running animation never do: a tap would cost 10 s and a scroll gesture minutes.
    // Every wait in this suite is on a condition, so the idle wait is not needed.
    await driver.updateSettings({ waitForIdleTimeout: 0 });
  },

  byTestId: (id) => `android=${uiSelector}.resourceId(${JSON.stringify(id)})`,
  byTestIdPattern: (pattern) =>
    `android=${uiSelector}.resourceIdMatches(${JSON.stringify(pattern)})`,
  firstScrollable: `android=${uiSelector}.scrollable(true)`,
  testIdAttribute: 'resource-id',
  // `checked` is reliable for both; `selected` is set on radios only, so `isSelected()` /
  // `toBeSelected()` misread checkboxes.
  checkedState: { attribute: 'checked', on: 'true' },

  showsText: async (element, text) => (await element.$$(byText(text)).length) > 0,

  // An element that goes between the lookup and this call (a loading view) is not on screen.
  isOnScreen: (element) => element.isDisplayed().catch(goneIfStale),

  scroll: (container, direction) =>
    driver.execute<boolean, [object]>('mobile: scrollGesture', {
      elementId: container.elementId,
      direction,
      percent: 0.6,
    }),

  // The keyboard does not get in the way of a scroll gesture here.
  dismissKeyboard: () => Promise.resolve(false),
  type: (field, value) => field.setValue(value),

  appId,
  async clearApp() {
    await driver.execute('mobile: clearApp', { appId: appId() });
  },
  async openLink(url) {
    await driver.execute('mobile: deepLink', { url, package: appId() });
  },
  dismissSignInPrompt: () => Promise.resolve(),

  // A crash leaves its stack trace in logcat.
  logTypes: ['logcat'],
  findCrash: (entries) => androidCrash(entries, appId()),
  videoExtension: 'mp4',
  async startRecording() {
    await driver.startRecordingScreen({ timeLimit: '300' });
  },
  stopRecording: () => driver.stopRecordingScreen(),
};
