# torqix-e2e

Black-box end-to-end tests for the Torqix mobile app, built with Appium, WebdriverIO, Mocha and TypeScript.

> **The app itself is closed-source.** This repository contains only the tests. It consumes a built `.apk` and never needs, copies or references the application source code. Credentials and environment-specific values are supplied through environment variables and are never committed.

## Status

The full testID registry and a screen-object layer for every feature are in place. The smoke spec and the Auth suite (Qase cases 2-6, 10, 11) exist; further Qase cases are automated one suite at a time. Android is exercised through the UiAutomator2 driver; locators already resolve on iOS, but iOS is not covered yet.

## Prerequisites

- Node.js 26 LTS (`nvm use` reads `.nvmrc`); Node 24 LTS still works. Odd-numbered releases (25, 27) are not supported by WebdriverIO or Appium.
- JDK 17 or newer, with `JAVA_HOME` set.
- Android SDK with `ANDROID_HOME` set, and `adb` on your `PATH`.
- A running Android emulator or a connected device (`adb devices` must list it as `device`).
- A built `.apk` of the app (see below).

## Setup

```bash
npm install
npx appium driver install uiautomator2
cp .env.example .env   # then set APP_PATH and the test account
```

`APP_PATH` points at the `.apk`, as an absolute path or relative to the repository root. Keep the file outside the repository; `*.apk` is git-ignored. `E2E_USER_EMAIL` and `E2E_USER_PASSWORD` are a dedicated test account; they are read only when a test signs in.

## Getting the .apk

The app is built in its own private repository. Ask a maintainer for a build, or produce one there. It must be a standalone `.apk` that bundles its JavaScript; a development client that loads code from a Metro server will not work. To confirm which package a build uses:

```bash
aapt2 dump badging /path/to/app.apk | grep package:
```

## Running

Start the emulator first, then:

```bash
npm run check       # type check + import rules
npm test            # all specs
npm run test:smoke  # smoke spec only
npm run test:auth   # Auth suite only
```

The WebdriverIO Appium service starts and stops a local Appium server for the run, so there is no need to launch Appium separately. Logs are written to `logs/`.

## CI

`.github/workflows/smoke-android.yml` runs the smoke spec on an x86_64 emulator. Start it by hand from the Actions tab (`workflow_dispatch`). It takes the APK from the latest successful `build-android.yml` run on the app repo's `main` (or the run ID you pass), checks that the package is the preview build, and signs in against staging.

Because this repository is public, the workflow is locked down:

- Secrets live in the `e2e-staging` environment, which only `main` may use: `E2E_USER_EMAIL`, `E2E_USER_PASSWORD` (a staging account registered through the normal sign-up) and `TORQIX_ARTIFACTS_TOKEN` (a fine-grained token scoped to the app repo only, with `Actions: read` and nothing else).
- There is no `pull_request` trigger, so code from a fork never runs with these secrets.
- Actions are pinned to commit SHAs (the repository requires it), the default `GITHUB_TOKEN` is read-only, and `npm ci` runs with `--ignore-scripts`.
- Nothing is uploaded. Appium logs and failure screenshots stay on the runner, and WebdriverIO logs at `warn` in CI so command arguments are not echoed to the public log.

## Qase

Test cases live in the Qase project `TQX`. Link a test to its case by wrapping the title with the case ID, so results land on the right case:

```ts
import { qase } from 'wdio-qase-reporter';

it(qase(123, 'User can log in'), async () => { /* ... */ });
it(qase([124, 125], 'Covers two cases'), async () => { /* ... */ });
```

Reporting is off by default. To enable it, put these in `.env` (the token is never committed; create it in Qase under Apps > API tokens):

```bash
QASE_MODE=testops
QASE_TESTOPS_API_TOKEN=...   # or export QASE_API_TOKEN in your shell profile; either works
```

Where results go:

| Goal | Variables |
|------|-----------|
| New run (default title from `qase.config.json`) | none |
| New named run, e.g. regression | `QASE_TESTOPS_RUN_TITLE="Regression 2026-12-08"` |
| Run tied to a test plan | `QASE_TESTOPS_PLAN_ID=<id>` |
| Add to an existing run | `QASE_TESTOPS_RUN_ID=<id>` (add `QASE_TESTOPS_RUN_COMPLETE=false` to keep it open) |

Always give a test its Qase ID: a test without one is not linked to any existing case. `qase.config.json` holds the non-secret defaults. If the workspace is on the EU cluster (`app-eu.qase.io`), set `QASE_TESTOPS_API_HOST=eu.qase.io`.

## Architecture

```
test/
  config/env.ts        typed access to environment variables
  core/
    test-ids.ts        every testID the app exposes, mirroring the app's testIds tree
    locators.ts        testID → platform selector (Android resource-id, iOS accessibility id)
    component.ts       Fragment / Component base: lookup, scroll-into-view, tap, type
    screen.ts          Screen base: root + loading state
  components/          reusable UI parts: TextField, sheets, choice groups, exercise editor, tab bar, toast
  screens/<feature>/   one screen object per screen; screens/index.ts exports them all
  flows/               multi-screen business steps (sign in, sign out)
  data/                test data and credentials
  specs/               *.e2e.ts, one per Qase suite (added as cases are automated)
```

Rules the layers follow:

- **One source of locators.** Selectors are built only from `testIds`; no text, XPath or index locators. `test-ids.ts` mirrors the app's `testIds` tree key for key, so a lookup in the app source maps 1:1. When the app adds or renames a testID, change it here first.
- **Specs talk to screens, never to selectors.** Screen objects expose intent (`signIn`, `choose('delete')`) and elements for assertions; they do not assert. Assertions live in specs and use `expect-webdriverio` matchers, which retry.
- **No sleeps.** Every wait is on a condition (`waitForDisplayed`, `waitForLoaded`, `waitUntil`).
- **Lists are addressed by entity.** Parameterised components (`programsScreen.card(id)`, `journalsTab.rowByName(name)`) resolve the entity ID from the item's testID.
- **Each spec file is independent.** A session starts from a fresh install (`noReset: false`); a spec builds the state it needs through flows.
- **Every import uses an alias** (`#core/*`, `#components/*`, `#screens`, `#flows/*`, `#data/*`, `#config/*`, defined in `package.json` `imports`); relative imports are not used. `npm run lint:imports` fails on them.
- **Every test carries its Qase ID.**

On failure a screenshot is saved to `logs/screenshots/`. With `CI` set, `.only` fails the run.

## Known gaps

- **Successful sign-up (Qase 1) is not automated.** It would create a real account and send a confirmation email on every run, and the backend rate-limits that. It needs a throwaway backend or a way to delete the accounts it creates.
- **The sign-up / sign-in switch link has no testID.** The app tags only the prompt text ("Don't have an account?"), so the link after it is tapped relative to that element (`tapTrailingLink`). Tagging the link in the app would remove this workaround.
- **State is reset with `pm clear`**, so `resetApp` is Android only.

## Finding locators

In React Native on Android, `testID` becomes the `resource-id` and `accessibilityLabel` becomes `content-desc`. To confirm what a build actually exposes, open the screen and connect [Appium Inspector](https://github.com/appium/appium-inspector) to `http://127.0.0.1:4723` with the capabilities from `wdio.conf.ts`. Do not commit screenshots or page sources that show real user data.

## License

MIT, see [LICENSE](LICENSE).
