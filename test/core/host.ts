import { availableParallelism, loadavg } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';

const POLL_INTERVAL = 5_000;
/** Below the sessions' `newCommandTimeout` (240 s): no Appium command is sent while waiting. */
const MAX_WAIT = 180_000;

/**
 * Waits until this machine's 1-minute load average is below its number of CPU cores.
 *
 * A freshly booted iOS simulator reports "booted" and then keeps indexing in the background for
 * minutes. On a CI runner that starves the app: the first tap of a run took 5 s, and the screen it
 * opened came after the 15 s wait had given up. There is no "settled" signal to wait for, so the
 * load stands in for it. Never fails the run: after MAX_WAIT the tests start anyway.
 */
export async function waitForQuietHost(): Promise<void> {
  const cores = availableParallelism();
  const load = () => loadavg()[0] ?? 0;
  const initial = load();
  const start = Date.now();
  while (load() >= cores && Date.now() - start < MAX_WAIT) await sleep(POLL_INTERVAL);
  const seconds = Math.round((Date.now() - start) / 1000);
  console.log(
    `Host load ${initial.toFixed(1)} -> ${load().toFixed(1)} (${cores} cores), waited ${seconds} s` +
      (load() >= cores ? '; still busy, starting anyway' : ''),
  );
}
