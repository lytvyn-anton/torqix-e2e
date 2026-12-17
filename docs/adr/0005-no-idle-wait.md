# 5. UiAutomator2 idle wait turned off

Status: accepted. Written 2026-12-17 from decisions made earlier in the project.

## Context

Before every command UiAutomator2 waits up to 10 s for the app to go idle. Screens with a running animation never do, so each tap cost 10 s and one scroll gesture minutes.

## Decision

The Android session sets `waitForIdleTimeout: 0` (`setUpSession` in `test/core/platform/android.ts`). The suite does not rely on idleness: every wait is on a condition (`waitForDisplayed`, `waitForLoaded`, `waitUntil`) and there are no sleeps.

## Consequences

- A command can run while the app is still animating. Specs therefore wait for the state they need, never for "nothing is happening".
- A flake that looks like "tapped too early" is fixed with a better condition, not by turning the idle wait back on.
