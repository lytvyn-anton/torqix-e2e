import { appendFileSync, existsSync, readFileSync } from 'node:fs';

/**
 * Attempts in which the app crashed, one JSON object per line. Kept apart from the test results: a
 * crash fails the run even when the retry passes, and the public summary lists it
 * (scripts/report-summary.ts).
 */
export const crashesLog = './logs/crashes.ndjson';

export interface Crash {
  /** Suite and test title. */
  test: string;
  /** The first line of the exception, or what else showed the crash. */
  reason: string;
}

export function logCrash(crash: Crash): void {
  appendFileSync(crashesLog, `${JSON.stringify(crash)}\n`);
}

export function readCrashes(file = crashesLog): Crash[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Crash);
}
