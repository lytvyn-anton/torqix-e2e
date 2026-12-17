# torqix-e2e

Black-box end-to-end tests for the Torqix mobile app, built with Appium, WebdriverIO, Mocha and TypeScript.

> **The app itself is closed-source.** This repository contains only the tests. It consumes a built `.apk` and never needs, copies or references the application source code. Credentials and environment-specific values are supplied through environment variables and are never committed.

## Status

The full testID registry and a screen-object layer for every feature are in place. The smoke spec (Qase case 4, sign in), the Auth suite (Qase 2, 3, 5, 6, 10, 11, plus the smoke spec) and the Profile suite (Qase 12, 13) exist; further Qase cases are automated one suite at a time. Android is exercised through the UiAutomator2 driver, iOS through the XCUITest driver on a simulator (`PLATFORM=ios`); the same specs run on both, locally and in CI. The whole suite passes on both.

## Prerequisites

- Node.js 26 LTS (`nvm use` reads `.nvmrc`); Node 24 LTS still works. Odd-numbered releases (25, 27) are not supported by WebdriverIO or Appium.
- JDK 17 or newer, with `JAVA_HOME` set.
- Android SDK with `ANDROID_HOME` set, and `adb` on your `PATH`.
- A running Android emulator or a connected device (`adb devices` must list it as `device`).
- A built `.apk` of the app (see below).
- For iOS only: macOS with Xcode and at least one iOS simulator runtime (`xcrun simctl list runtimes`), and a simulator build of the app (`.app`).

## Setup

```bash
npm install
npx appium driver install uiautomator2
cp .env.example .env   # then set APP_PATH and the test account
```

`APP_PATH` points at the `.apk`, as an absolute path or relative to the repository root. Keep the file outside the repository; `*.apk` is git-ignored. `E2E_ANDROID_USER_EMAIL` and `E2E_IOS_USER_EMAIL` are dedicated test accounts, one per platform, and `E2E_USER_PASSWORD` is their common password; they are read only when a test signs in.

The XCUITest driver comes with `npm install`.

## Getting the .apk

The app is built in its own private repository. Ask a maintainer for a build, or produce one there. It must be a standalone `.apk` that bundles its JavaScript; a development client that loads code from a Metro server will not work. To confirm which package a build uses:

```bash
aapt2 dump badging /path/to/app.apk | grep package:
```

## Running

Start the emulator first (give it at least 4 GB of RAM, e.g. `emulator -avd <name> -memory 4096`), then:

```bash
npm run check                  # type check, lint, formatting, suite names vs the CI workflow
npm run format                 # apply Prettier
npm test                       # all specs
npm test -- --suite smoke      # one suite (smoke, auth, profile)
```

To run on iOS, point `APP_PATH` at a simulator `.app` (the folder, or a `.zip` of it) and set `PLATFORM`:

```bash
PLATFORM=ios npm test -- --suite smoke
```

`IOS_DEVICE_NAME` picks the simulator (default `iPhone 17`) and `IOS_PLATFORM_VERSION` its iOS version (default: the newest installed runtime). Appium boots the simulator itself. The first session builds WebDriverAgent, which can take a few minutes. To skip the build, download the one that matches the installed driver and set `IOS_PREBUILT_WDA_PATH` to its `.app` (download it again after a driver update):

```bash
npx appium driver run xcuitest download-wda -- --kind=sim --platform=iOS --outdir="$HOME/wda-sim"
export IOS_PREBUILT_WDA_PATH="$HOME/wda-sim/WebDriverAgentRunner-Runner.app"
```

As with Android, a debug build that loads its JavaScript from Metro shows a red error screen instead of the app.

Suites are defined once, in `test/config/suites.ts`. Adding one means adding its name to the `suite` choice in `.github/workflows/e2e.yml` too; `npm run check` fails when the two lists differ.

On macOS, keep the machine awake for a long run (`caffeinate -i npm test`): if it sleeps, Appium commands stall for minutes and tests time out.

The WebdriverIO Appium service starts and stops a local Appium server for the run, so there is no need to launch Appium separately. Logs are written to `logs/`.

## CI

`.github/workflows/e2e.yml` (workflow "E2E") runs the suite against a build from the private app repo (`torqix`): Android on an emulator (Ubuntu runner), iOS on a simulator (`macos-26` runner). Two ways to start it:

- **From the app repo:** running `build-android.yml` or `build-ios.yml` there with `run_e2e` on builds the app and sends a `repository_dispatch` (`app-build-ready`, payload `{run_id, sha, platform}`, IDs only). This workflow then tests exactly that build, suite `all`. GitHub runs `repository_dispatch` workflows from the default branch only, so changes to `e2e.yml` take effect after they are merged.
- **By hand** (Actions tab): inputs `platform` (`android`, `ios`) and `suite` (`all` by default, `smoke`, `auth`, `profile`). It takes the latest successful `build-<platform>.yml` run on the app repo's `main`, and finds its `torqix-<platform>-preview-*` artifact (the APK, or the zipped simulator `.app`) by listing the run's artifacts. If the artifact has expired, the run fails and asks for a new build in `torqix`.

The job summary shows which `torqix` run and commit were tested, the suite and the result. The last job sets the commit status `e2e / <platform>` (success or failure, also when the run is cancelled or cannot get a build) on the built commit in `torqix`, linking back to the run. Each platform has its own test account, so an Android and an iOS run can overlap, but runs on the same platform do not: a new run waits for the one in progress. GitHub keeps only one waiting run, so a third run on the same platform cancels the one that was waiting (it reports failure on its commit).

The iOS job downloads the prebuilt WebDriverAgent that matches the installed XCUITest driver, instead of building it. If the download fails, the first session builds it, which adds about 10 minutes. Before the first test the job waits, for up to 3 minutes, until the load of the freshly booted simulator drops (`#core/host`, called from `#core/platform/ios`); the job log says how long it waited.

Secrets live in the `e2e-staging` environment (only `main` can use it): `E2E_ANDROID_USER_EMAIL`, `E2E_IOS_USER_EMAIL` and `E2E_USER_PASSWORD` (a test account per platform, same password), `TORQIX_ARTIFACTS_TOKEN` (fine-grained token, `Actions: read` on the app repo), `TORQIX_STATUS_TOKEN` (fine-grained token, `Commit statuses: write` on the app repo only; used only by the last job) and `DEBUG_ARTIFACTS_AGE_RECIPIENT` (an age public key).

`.github/workflows/check.yml` (workflow "Check") runs `npm run check` and `npm audit --audit-level=high` on every push to any branch. It uses no secrets and no environment, so a branch is checked before it is merged. Dependabot (`.github/dependabot.yml`) proposes npm and GitHub Actions updates weekly.

This repository is public: do not add `pull_request` triggers, and never upload logs, screenshots or videos unencrypted.

## Reports

Every run writes Allure results to `logs/allure-results`, and two reports are built from them:

- **Job summary (public).** `scripts/report-summary.ts` renders the totals, a table per suite, the failed and flaky tests with Qase links, the slowest tests, tests that did not run because a hook failed before them, and spec files that failed outside their tests (for example, when the session could not be created). Only the first line of each error is shown, cleaned of secret values from the environment, e-mail addresses and quoted values (typed text). The same script feeds the counts in the commit status.
- **Allure 3 report (encrypted).** A single self-contained `index.html` (config in `allurerc.mjs`) with steps, retries, screenshots and screen recordings of failed attempts. A failed hook leaves a screenshot and the device log, but no recording. In CI it is packed with the rest of `logs/` (Appium log included) into the artifact `e2e-report-encrypted`, encrypted to the public key in the `DEBUG_ARTIFACTS_AGE_RECIPIENT` secret, and kept for 7 days. The `debug_artifacts` input also keeps media of passing tests.

```bash
npm run report                     # local run: build and open the Allure report from logs/
npm run report:open -- <run-id>    # CI run: download, decrypt (age key at ~/.config/age/torqix-e2e.key
                                   # or AGE_IDENTITY) and open it from a temp folder
```

Failed tests are retried once in CI (`E2E_RETRIES` overrides it; 0 locally). A test that passes on a retry counts as passed in the commit status and is listed as flaky in both reports.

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
  config/suites.ts     suite names and their spec files
  core/
    platform/          everything that differs between Android and iOS, behind platform(); lint forbids driver.isIOS elsewhere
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

- **One source of locators.** Selectors are built only from `testIds`; no text, XPath or index locators. `test-ids.ts` mirrors the app's `testIds` tree key for key, so a lookup in the app source maps 1:1. The app ships a `test-ids.json` next to every build (artifact `torqix-test-ids-<platform>-<sha>`), and the E2E workflow diffs it against `test-ids.ts` before the run: a testID the app renamed or removed fails the check with a diff, one it only added is a warning. Run it by hand with `npm run check:test-ids -- <test-ids.json>`. When the app adds or renames a testID, change it here.
- **Specs talk to screens, never to selectors.** Screen objects expose intent (`signIn`, `choose('delete')`) and elements for assertions; they do not assert. Assertions live in specs and use `expect-webdriverio` matchers, which retry.
- **No sleeps.** Every wait is on a condition (`waitForDisplayed`, `waitForLoaded`, `waitUntil`). `waitForLoaded` first waits for a positive sign that the screen opened (its root or a loading indicator), then for the indicator to go, both within the screen's `loadingTimeout`. UiAutomator2's own idle wait is turned off (`waitForIdleTimeout: 0`): animated screens never go idle and each command would wait 10 s.
- **"Not rendered" is checked by scrolling.** An element below the fold is not displayed either, so absence inside a scrolling form goes through `isReachable` (e.g. `equipment.offers(item)`), which looks through the whole container.
- **Scrolling is bounded.** An element in a scroll container is reached by `mobile: scrollGesture`, at most 10 swipes each way; `UiScrollable.scrollIntoView` is not used, as it can run for minutes on a re-rendering list.
- **Radio and checkbox state is read from `checked`** (`expectChecked` in `#core/matchers`); `toBeSelected` misreads checkboxes on Android.
- **Lists are addressed by entity.** Parameterised components (`programsScreen.card(id)`, `journalsTab.rowByName(name)`) resolve the entity ID from the item's testID.
- **Each spec file is independent.** A session starts from a fresh install (`noReset: false`); a spec builds the state it needs through flows.
- **Every import uses an alias** (`#core/*`, `#components/*`, `#screens`, `#flows/*`, `#data/*`, `#config/*`, defined in `package.json` `imports`); relative imports are not used. ESLint (`npm run lint`) fails on them.
- **Every test carries its Qase ID.**
- **Lint catches what the type checker cannot.** ESLint runs typescript-eslint's `strictTypeChecked` rules, so a missing `await` before `expect()`, `tap()` or a wait fails `npm run check`, and so do `.only`, `browser.pause()` and `browser.debug()`. typescript-eslint needs the TypeScript compiler API, which TypeScript 7 does not ship yet: `typescript` in `package.json` is the TypeScript 6 API package (`@typescript/typescript6`), loaded only by lint, and `tsc` is TypeScript 7 (`@typescript/native`).

On failure a screenshot and a screen recording are saved to `logs/artifacts/` (for every test with `DEBUG_ARTIFACTS=true`). With `CI` set, `.only` fails the run.

## Known gaps

- **Successful sign-up (Qase 1) is not automated.** It would create a real account and send a confirmation email on every run, and the backend rate-limits that. It needs a throwaway backend or a way to delete the accounts it creates.
- **The sign-up / sign-in switch link has no testID.** The app tags only the prompt text ("Don't have an account?"), so the link after it is tapped relative to that element (`tapTrailingLink`). Tagging the link in the app would remove this workaround.
- **Profile save failure (Qase 14) and the empty states (Qase 15, 32, 42, 47, 51) are not automated.** The test accounts keep their programs, journals and profile; empty states need a separate, empty account, and the save failure needs the network cut mid-test.
- **The test account's profile alternates between two fixtures.** Profile tests save whichever of the two in `#data/profiles` is not stored, so every save is a real change.
- **iOS runs on simulators only.** `resetApp` empties the app's data container (`mobile: clearApp`), which XCUITest offers only on a simulator.
- **iOS needs a code-signed simulator build.** Ad-hoc is enough (torqix `build-ios.yml` does it): without signing the app has no Keychain access, so signing in and signing up fail in the app itself.
- **iOS shows its own "Save Password?" sheet after every sign-in.** A signed build gets it from AutoFill, and a simulator has no supported switch to turn it off, so `signIn` (`#flows/auth.flow`) taps "Not Now". The label is matched in English, the simulators' language.
- **The iOS on-screen keyboard blocks scrolling.** A scroll gesture starts where the keyboard is, so `scrollTo` first closes it with a tap on the container's empty left margin (the number pad has no Done key). A local simulator that has seen a hardware keyboard hides the on-screen one, so this shows up in CI first.
- **XCUITest drops typed characters now and then.** On iOS `type` reads the field back and types again (up to 3 times); a secure field is compared by length only.

## Finding locators

In React Native on Android, `testID` becomes the `resource-id` and `accessibilityLabel` becomes `content-desc`. To confirm what a build actually exposes, open the screen and connect [Appium Inspector](https://github.com/appium/appium-inspector) to `http://127.0.0.1:4723` with the capabilities from `test/core/platform/`. Do not commit screenshots or page sources that show real user data.

## License

MIT, see [LICENSE](LICENSE).
