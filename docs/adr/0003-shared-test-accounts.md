# 3. One test account per platform, shared by the specs

Status: accepted. Written 2026-12-17 from decisions made earlier in the project.

## Context

Creating an account sends a confirmation email and the backend rate-limits it, so a test cannot make a fresh account per run. The tests need a signed-in user with a stored profile.

## Decision

Each platform has its own registered account (`E2E_ANDROID_USER_EMAIL`, `E2E_IOS_USER_EMAIL`), with one shared password. Specs reuse the account and start from `resetApp()` (the app's data is cleared, the account is not).

- The Profile tests save whichever of two fixtures (`#data/profiles`) is not stored, so every save is a real change without having to know the stored state.
- Two runs on the same platform would overwrite each other's profile, so `e2e.yml` has a concurrency group per workflow, ref and platform with `cancel-in-progress: false`: a new run waits. GitHub keeps one waiting run per group, so a third cancels the second.
- An Android and an iOS run can overlap, because their accounts differ.

## Consequences

- Same-platform runs queue. An account pool or a per-run account would remove the queue and is in the backlog.
- The accounts keep their data, so empty states and screens that need a program or a journal cannot be reached until a spec creates that data or a separate empty account exists.
