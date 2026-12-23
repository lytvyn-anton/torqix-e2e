import { availableParallelism, loadavg } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';

const POLL_INTERVAL = 5_000;
/** Below the sessions' `newCommandTimeout` (240 s): no Appium command is sent while waiting. */
const MAX_WAIT = 180_000;
/** Samples in each of the two periods compared: 30 s, as macOS updates its averages every 5 s. */
const PERIOD_SAMPLES = 6;
/** The load is still falling while a period's load is below this share of the period before. */
const STILL_FALLING = 0.9;

interface Sample {
  time: number;
  /** The system's 1-minute load average. */
  average: number;
}

/**
 * The load between two samples. The 1-minute average decays exponentially, so it stays high for
 * minutes after the load itself has dropped; this takes the older load out of it.
 */
function loadBetween(from: Sample, to: Sample): number {
  const decay = Math.exp((from.time - to.time) / 60_000);
  return Math.max(0, (to.average - from.average * decay) / (1 - decay));
}

/** Whether the load of the last period is no longer clearly below that of the period before. */
function stoppedFalling(samples: readonly Sample[]): boolean {
  const start = samples.at(-1 - 2 * PERIOD_SAMPLES);
  const middle = samples.at(-1 - PERIOD_SAMPLES);
  const end = samples.at(-1);
  if (!start || !middle || !end) return false;
  return loadBetween(middle, end) >= STILL_FALLING * loadBetween(start, middle);
}

/**
 * Waits until the load of this machine is below its number of CPU cores, or has stopped falling.
 *
 * A freshly booted iOS simulator reports "booted" and then keeps indexing in the background for
 * minutes. On a CI runner that starves the app: the first tap of a run took 5 s, and the screen it
 * opened came after the 15 s wait had given up. There is no "settled" signal to wait for, so the
 * load stands in for it. On the 3-core runner it stays far above the number of cores for the whole
 * run, so once it stops falling, waiting longer gains nothing. Never fails the run: after MAX_WAIT
 * the tests start anyway.
 */
export async function waitForQuietHost(): Promise<void> {
  const cores = availableParallelism();
  const sample = (): Sample => ({ time: Date.now(), average: loadavg()[0] ?? 0 });
  const first = sample();
  const samples = [first];
  let last = first;
  let outcome: string | undefined;
  while (!outcome) {
    if (last.average < cores) outcome = 'quiet';
    else if (stoppedFalling(samples)) outcome = 'no longer falling';
    else if (last.time - first.time >= MAX_WAIT) outcome = 'still falling, starting anyway';
    else {
      await sleep(POLL_INTERVAL);
      last = sample();
      samples.push(last);
    }
  }
  const averages = samples.map(({ average }) => average.toFixed(0)).join(' ');
  console.log(
    `Host load (${cores} cores) after ${Math.round((last.time - first.time) / 1000)} s: ${outcome}. ` +
      `1-minute averages: ${averages}`,
  );
}
