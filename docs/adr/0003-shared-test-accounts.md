# 3. One test account per platform, shared by the specs

Status: accepted. Written 2026-12-17 from decisions made earlier in the project; amended 2026-12-23 (state set up through the API).

## Context

Creating an account sends a confirmation email and the backend rate-limits it, so a test cannot make a fresh account per run. The tests need a signed-in user with a stored profile.

## Decision

Each platform has its own registered account (`E2E_ANDROID_USER_EMAIL`, `E2E_IOS_USER_EMAIL`), with one shared password. Specs reuse the account and start from `resetApp()`, which clears the app's data, not the account's.

- A test sets up the account's state itself, through the API and before the app signs in (`Account` in `#data/account`): `reset()` calls the staging-only `reset_my_data()` function, which acts with the account's own session, so no service key is needed. Setting up at the start, not cleaning up at the end, also covers a run that died halfway.
- The Profile tests store one of two fixtures (`#data/profiles`) and save the other in the app, so every save is a real change.
- Two runs on the same platform would overwrite each other's data, so `e2e.yml` has a concurrency group per workflow, ref and platform with `cancel-in-progress: false`: a new run waits. GitHub keeps one waiting run per group, so a third cancels the second.
- An Android and an iOS run can overlap, because their accounts differ.

## Consequences

- Same-platform runs queue. An account pool or a per-run account would remove the queue and is in the backlog.
- A local run uses the same account as CI: started during a CI run on the same platform, it breaks that run.
- Every test can start from an empty account or from one with known data.
