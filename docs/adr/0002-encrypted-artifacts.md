# 2. Encrypted debug artifacts, and what is public

Status: accepted. Written 2026-12-17 from decisions made earlier in the project.

## Context

The app is closed-source and the repository is public, so the Actions log, the job summary and artifacts can be read by anyone. A failing test needs screenshots, screen recordings, the Appium log and the device log to be understood, and those show the app's screens and test-account data.

## Decision

- **Public:** the Actions log and the job summary. Both go through one cleaner (`test/core/clean-text.ts`, with unit tests): it removes secret values from the environment, tokens, e-mail addresses, the backend's address and quoted (typed) values. The log holds the full message and stack of a failed test, because the WebdriverIO launcher prints them whatever the reporter, so CI starts the suite with `npm run test:ci`. The summary shows only the first line of each error.
- **Not public:** screenshots, recordings, logs and the Allure report go into one archive, encrypted with `age` to the public key in the `DEBUG_ARTIFACTS_AGE_RECIPIENT` secret, uploaded as `e2e-report-encrypted` and kept for 7 days. Only the holder of the private key can open it (`npm run report:open -- <run-id>`).
- Nothing is uploaded unencrypted.

## Consequences

- Debugging a CI failure needs the private key and a download step; the public summary is for triage only.
- A new kind of secret needs a pattern and a test in the cleaner.
- Every new kind of evidence goes through the same archive. Adding an unencrypted upload is a violation of this decision.
