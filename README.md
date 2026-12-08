# torqix-e2e

Black-box end-to-end tests for the Torqix mobile app, built with Appium, WebdriverIO, Mocha and TypeScript.

> **The app itself is closed-source.** This repository contains only the tests. It consumes a built `.apk` and never needs, copies or references the application source code. Credentials and environment-specific values are supplied through environment variables and are never committed.

## Status

Skeleton plus a single smoke test (app launches, login screen is visible). The Android build is what is currently exercised through the UiAutomator2 driver; iOS is not covered yet.

## Prerequisites

- Node.js 24 LTS (`nvm use` reads `.nvmrc`). Node 25 is not supported by WebdriverIO or Appium.
- JDK 17 or newer, with `JAVA_HOME` set.
- Android SDK with `ANDROID_HOME` set, and `adb` on your `PATH`.
- A running Android emulator or a connected device (`adb devices` must list it as `device`).
- A built `.apk` of the app (see below).

## Setup

```bash
npm install
npx appium driver install uiautomator2
cp .env.example .env   # then set APP_PATH
```

`APP_PATH` points at the `.apk`, as an absolute path or relative to the repository root. Keep the file outside the repository; `*.apk` is git-ignored.

## Getting the .apk

The app is built in its own private repository. Ask a maintainer for a build, or produce one there. It must be a standalone `.apk` that bundles its JavaScript; a development client that loads code from a Metro server will not work. To confirm which package a build uses:

```bash
aapt2 dump badging /path/to/app.apk | grep package:
```

## Running

Start the emulator first, then:

```bash
npm run typecheck   # static type check
npm test            # all specs
npm run test:smoke  # smoke spec only
```

The WebdriverIO Appium service starts and stops a local Appium server for the run, so there is no need to launch Appium separately. Logs are written to `logs/`.

## Finding locators

Locate elements by `testID` rather than text or position. In React Native on Android, `testID` becomes the `resource-id` and `accessibilityLabel` becomes `content-desc`.

1. Install a build on the emulator and open the screen of interest.
2. Open [Appium Inspector](https://github.com/appium/appium-inspector) and connect to `http://127.0.0.1:4723` with the same capabilities as in `wdio.conf.ts`.
3. Select the element and read its `resource-id` (or `content-desc`).
4. Add it to the matching page object under `test/pageobjects/`.

Do not commit screenshots or page sources that show real user data.

## Project layout

```
test/pageobjects/   page objects: locators and actions per screen
test/specs/         specs, named *.e2e.ts
wdio.conf.ts        WebdriverIO configuration (reads APP_PATH from the environment)
```

## License

MIT, see [LICENSE](LICENSE).
