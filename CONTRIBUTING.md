# Contributing

A new test takes about 15 minutes when the screen already exists, a little more when it does not. Read [docs/architecture.md](docs/architecture.md) first for the layers and rules; the steps below follow them.

## Before you start

Follow the Setup and Running sections of the [README](README.md): Node, JDK, Android SDK or Xcode, a build of the app, and a `.env` with the test account. Run `npm test -- --suite smoke` once to see that your setup works.

## A new test, step by step

1. **testID.** Find the element's testID in `test/core/test-ids.ts`. If the app does not expose one, do not fall back to text, XPath or an index: ask for the testID in the app and add it here once a build has it. The key must mirror the app's `testIds` tree, because CI diffs the registry against the build's `test-ids.json`.
2. **Screen object.** If the screen has no object in `test/screens/<feature>/`, add one: extend `Screen`, pass its root (every root it can render, if it has empty or error states) and its loading testID, and export it from `test/screens/index.ts`. The root of a screen is its container, never a field or a section: those scroll out of view and make an open screen look closed. Methods express intent (`signIn`, `choose('delete')`) and return nothing or the next screen; elements for assertions are exposed as getters. A screen object never asserts.
3. **Flow.** If a step spans several screens and more than one spec needs it, put it in `test/flows/`. Otherwise keep it in the spec.
4. **Spec.** Add `it(qase(<case id>, 'Title'), ...)` to a spec in `test/specs/`, or a new `*.e2e.ts`. Start from `resetApp()`. Set up the data the test needs with `Account` (see below), then `signInBySession(account)`. Assert with `expect` or the helpers in `#core/matchers`; every wait is on a condition, never a sleep.
5. **New suite?** Add it to `test/config/suites.ts` and to the `suite` options of `.github/workflows/e2e.yml`. `npm run check:suites` fails when the two differ.
6. **Check.** `npm run check` runs the type check, lint, formatting and the suite list check. Fix what it reports (`npm run format` applies Prettier). Lint also fails on a missing `await`, `.only`, `browser.pause()` and relative imports; use the `#` aliases.
7. **Run it.** `npm test -- --suite <name>` on Android, and on iOS with `PLATFORM=ios`. A test is not done until it passes on both, or a known difference is written down in the README under Known gaps.

## Test data and accounts

Tests sign in with the per-platform account from `.env` and share it. A test does not rely on what is in the account: it calls `account.reset()` or stores what it needs, and need not clean up after itself. Programs and journals come from the factories, for example `account.createProgram(program())`; override only the fields the test is about. Do not create real accounts in a test: that sends email and the backend rate-limits it.

## Pull requests

- One topic per PR; the title says what changed, in English. CI runs `check` on every push; the E2E workflow runs only on `main` (see [ADR 0001](docs/adr/0001-no-pull-request-trigger.md)), so a change to the suite on a branch is tested locally, and on CI after the merge.
- Never commit credentials, `.env`, builds, screenshots or page sources that show real user data.
- Do not add `pull_request` triggers to a workflow.
