import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type Platform = 'android' | 'ios';

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not set. Copy .env.example to .env and fill it in.`);
  }
  return value;
}

function optional(name: string): string | undefined {
  return process.env[name]?.trim() || undefined;
}

function platform(): Platform {
  const value = (optional('PLATFORM') ?? 'android').toLowerCase();
  if (value !== 'android' && value !== 'ios') {
    throw new Error(`PLATFORM must be "android" or "ios", got "${value}".`);
  }
  return value;
}

/**
 * The newest iOS simulator runtime installed on this Mac. Without a version the driver assumes the
 * Xcode SDK's own (e.g. 27.2), which fails when only an older runtime (27.0) is installed.
 */
function newestIosRuntime(): string {
  const { runtimes } = JSON.parse(
    execFileSync('xcrun', ['simctl', 'list', 'runtimes', '--json'], { encoding: 'utf8' }),
  ) as {
    runtimes: { platform: string; version: string; isAvailable: boolean }[];
  };
  const versions = runtimes
    .filter((runtime) => runtime.platform === 'iOS' && runtime.isAvailable)
    .map((runtime) => runtime.version)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const newest = versions.at(-1);
  if (!newest)
    throw new Error('No iOS simulator runtime is installed (xcrun simctl list runtimes).');
  return newest;
}

/**
 * A key of the iOS build's Info.plist at APP_PATH: a `.app` folder, or a `.zip` with the `.app` at
 * its top level.
 */
function iosInfo(appPath: string, key: string): string {
  // Bytes, not text: a built app's Info.plist is usually in the binary format.
  let plist: Buffer;
  if (appPath.endsWith('.zip')) {
    const entries = execFileSync('unzip', ['-Z1', appPath], { encoding: 'utf8' }).split('\n');
    const entry = entries.find((name) => /^[^/]+\.app\/Info\.plist$/.test(name));
    if (!entry) throw new Error(`No <name>.app/Info.plist at the top level of ${appPath}.`);
    plist = execFileSync('unzip', ['-p', appPath, entry]);
  } else {
    plist = readFileSync(`${appPath}/Info.plist`);
  }
  return execFileSync('plutil', ['-extract', key, 'raw', '-o', '-', '-'], {
    input: plist,
    encoding: 'utf8',
  }).trim();
}

export const env = {
  /** The platform the run targets: picks the Appium capabilities. `android` unless PLATFORM says otherwise. */
  platform: platform(),
  /** The app build under test: an Android `.apk`, or an iOS simulator `.app` (a folder) or its `.zip`. */
  get appPath(): string {
    const path = resolve(required('APP_PATH'));
    if (!existsSync(path)) {
      throw new Error(`APP_PATH does not exist: ${path}`);
    }
    return path;
  },
  deviceName: optional('ANDROID_DEVICE_NAME') ?? 'Android Emulator',
  ios: {
    /**
     * The build's bundle id, read from its Info.plist. XCUITest reports `bundleId` in the session
     * capabilities only when it was requested, and the suite needs it to reset the app and query its state.
     */
    get bundleId(): string {
      return iosInfo(env.appPath, 'CFBundleIdentifier');
    },
    /** The build's executable: the process name its lines carry in the simulator log. */
    get executable(): string {
      return iosInfo(env.appPath, 'CFBundleExecutable');
    },
    /** Simulator to run on, as `xcrun simctl list devices` names it. */
    deviceName: optional('IOS_DEVICE_NAME') ?? 'iPhone 17',
    /** Simulator iOS version, e.g. 27.0. Unset: the newest installed simulator runtime. */
    get platformVersion(): string {
      return optional('IOS_PLATFORM_VERSION') ?? newestIosRuntime();
    },
    /** A prebuilt WebDriverAgent simulator `.app`. Unset: the driver builds it with xcodebuild. */
    prebuiltWdaPath: optional('IOS_PREBUILT_WDA_PATH'),
  },
  ci: process.env.CI === 'true',
  /** Marks the data a run creates: the CI run, or `local`. */
  runId: optional('GITHUB_RUN_ID') ?? 'local',
  required,
};
