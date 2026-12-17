# 2. Encrypted debug artifacts, and what is public

Status: accepted. Written 2026-12-17 from decisions made earlier in the project.

## Context

The app is closed-source and the repository is public, so the Actions log, the job summary and artifacts can be read by anyone. A failing test needs screenshots, screen recordings, the Appium log and the device log to be understood, and those show the app's screens and test-account data.

## Decision

- **Public:** the Actions log (the `dot` reporter prints no failure stacks) and the job summary. The summary shows only the first line of each error, cleaned of secret values from the environment, e-mail addresses and quoted (typed) values, and Allure steps hide typed values.
- **Not public:** screenshots, recordings, logs and the Allure report go into one archive, encrypted with `age` to the public key in the `DEBUG_ARTIFACTS_AGE_RECIPIENT` secret, uploaded as `e2e-report-encrypted` and kept for 7 days. Only the holder of the private key can open it (`npm run report:open -- <run-id>`).
- Nothing is uploaded unencrypted.

## Consequences

- Debugging a CI failure needs the private key and a download step; the public summary is for triage only.
- Every new kind of evidence goes through the same archive. Adding an unencrypted upload is a violation of this decision.
