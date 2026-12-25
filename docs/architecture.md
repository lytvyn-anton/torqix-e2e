# Architecture

The suite is black-box: it drives a built app through Appium and never reads the app's source. Specs describe behaviour, screen objects know the screens, and one thin layer knows the platform.

```
specs/        what is tested (one *.e2e.ts per Qase suite, plus the census)
  |
flows/        multi-screen steps: app (reset, restart), auth (sign in/out), profile (open, change)
  |
screens/      one screen object per screen          components/   parts used by many screens
  |                                                   (text field, sheets, choice, add menu, tab bar)
  +------------------------+---------------------------+
                           |
core/         Fragment / Component / Screen base, locators, test-ids registry, matchers, report steps
  |
core/platform/  everything that differs between Android and iOS, behind platform()
  |
Appium (UiAutomator2 / XCUITest) -> emulator or simulator -> the app build
```

A layer calls only the ones below it. Specs never touch selectors; screen objects never assert.

## Where things live

```
test/
  config/env.ts        typed access to environment variables
  config/suites.ts     suite names and their spec files (the only list; check.yml compares it with e2e.yml)
  config/timeouts.ts   named timeouts
  core/
    platform/          android.ts, ios.ts behind platform(); lint forbids driver.isIOS and comparing env.platform elsewhere
    test-ids.ts        every testID the app exposes, mirroring the app's testIds tree
    locators.ts        testID -> platform selector (Android resource-id, iOS accessibility id)
    component.ts       Fragment / Component base: lookup, scroll-into-view, tap, type
    loading-component.ts   root(s) + loading state, waitForLoaded(); for a screen or a part of one
    screen.ts          Screen base
    matchers.ts        expectDisplayed, expectChecked, expectToShow, expectEventually
    report.ts          step() for the Allure and Qase reports, typed values hidden
    crashes.ts         crashes of the app during a run; any of them makes it red
    clean-text.ts      removes secrets and typed text from the public log and summary
    spec-files.ts      reporter helpers
  components/          reusable UI parts
  screens/<feature>/   screen objects; screens/index.ts exports them
  flows/               business steps over several screens
  data/                test data: users, fixtures, factories, and Account (sets it up through the API)
  specs/               *.e2e.ts
  unit/                *.test.ts: tests of the suite's own helpers, without a device (node --test)
scripts/               check-suites, check-test-ids, e2e-ios-local, test-ci, report-summary, report-open
.github/workflows/     e2e.yml (runs the suite on a build), check.yml (static checks on every push),
                       rerun-no-runner.yml (starts a run again that got no macOS runner)
```

A screen object is added together with the first spec that uses it. The census spec (`census.e2e.ts`) is the exception that proves the rule: it opens every screen, those of a program and a journal included, so the root and loading testIDs of those screen objects are checked on both platforms. A screen with several states (list, empty, error) lists every root it can render; a root that exists only in one state would make the screen look closed in the others.

## Rules the layers follow

- **One source of locators.** Selectors are built only from `testIds`; no text, XPath or index locators. `test-ids.ts` mirrors the app's `testIds` tree key for key, so a lookup in the app source maps 1:1. The app ships a `test-ids.json` next to every build (artifact `torqix-test-ids-<platform>-<sha>`), and the E2E workflow diffs it against `test-ids.ts` before the run: a testID the app renamed or removed fails the check with a diff, one it only added is a warning. Run it by hand with `npm run check:test-ids -- <test-ids.json>`. When the app adds or renames a testID, change it here.
- **Specs talk to screens, never to selectors.** Screen objects expose intent (`signIn`, `choose('delete')`) and elements for assertions; they do not assert. Assertions live in specs and use `expect-webdriverio` matchers, which retry.
- **No sleeps.** Every wait is on a condition (`waitForDisplayed`, `waitForLoaded`, `waitUntil`). `waitForLoaded` first waits for a positive sign that the screen opened (its root or a loading indicator), then for the indicator to go, both within the screen's `loadingTimeout`. UiAutomator2's own idle wait is turned off (`waitForIdleTimeout: 0`): animated screens never go idle and each command would wait 10 s.
- **"Not rendered" is checked by scrolling.** An element below the fold is not displayed either, so absence inside a scrolling form goes through `isReachable` (e.g. `equipment.offers(item)`), which looks through the whole container.
- **Scrolling is bounded.** An element in a scroll container is reached by `mobile: scrollGesture`, at most 10 swipes each way; `UiScrollable.scrollIntoView` is not used, as it can run for minutes on a re-rendering list.
- **Radio and checkbox state is read from `checked`** (`expectChecked` in `#core/matchers`); `toBeSelected` misreads checkboxes on Android.
- **Lists are addressed by entity.** Parameterised components (`programsScreen.card(id)`, `programsScreen.cardByName(name)`) resolve the entity ID from the item's testID.
- **Each spec file is independent.** A spec starts with `resetApp` (clears the app's data and launches it). What must be in the account before the test is set up through the API: `Account` (`#data/account`) resets it, stores a profile and creates what the factories (`#data/factories`) describe. Do it before the app signs in, or the app shows what it has cached. Only what the test is about goes through the UI. What the app saved is read back through the API too (`account.programs()` with `expectEventually`): it is faster than reopening the screen and tells an app bug from a backend one. One test per suite also reopens the screen, so that the display is checked.
- **Every import uses an alias** (`#core/*`, `#components/*`, `#screens`, `#flows/*`, `#data/*`, `#config/*`, defined in `package.json` `imports`); relative imports are not used. ESLint (`npm run lint`) fails on them.
- **Every test that has a Qase case carries its ID** (`qase(12, 'Title')`). The census has none: it checks the screen objects, not a case.
- **Lint catches what the type checker cannot.** ESLint runs typescript-eslint's `strictTypeChecked` rules, so a missing `await` before `expect()`, `tap()` or a wait fails `npm run check`, and so do `.only`, `browser.pause()` and `browser.debug()`. typescript-eslint needs the TypeScript compiler API, which TypeScript 7 does not ship yet: `typescript` in `package.json` is the TypeScript 6 API package (`@typescript/typescript6`), loaded only by lint, and `tsc` is TypeScript 7 (`@typescript/native`).
