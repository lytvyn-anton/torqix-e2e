import { appendFileSync } from 'node:fs';
import WDIOReporter, { type RunnerStats } from '@wdio/reporter';

/**
 * What each spec file was to run and how it ended, one JSON object per line, joined by `cid` in
 * scripts/report-summary.ts. Allure only knows tests that started: a file whose session was never
 * created, or that crashed while loading, leaves no results there, and neither do the tests Mocha
 * drops after a failed hook.
 */
export const specFilesLog = './logs/spec-files.ndjson';

export function logSpecFile(entry: {
  cid: string;
  exitCode?: number;
  specs?: string[];
  /** Every test of the file: suite titles and test title, joined like Allure's `fullName`. */
  planned?: string[];
  error?: string;
}): void {
  appendFileSync(specFilesLog, `${JSON.stringify(entry)}\n`);
}

let plannedLogged = false;

/** Logs every test of the running spec file, once per worker. Takes the Mocha context of any test or hook. */
export function logPlannedTests({ test }: Mocha.Context): void {
  const cid = process.env.WDIO_WORKER_ID;
  if (plannedLogged || !cid || !test) return;
  plannedLogged = true;
  let root = test.parent;
  while (root?.parent) root = root.parent;
  const planned: string[] = [];
  root?.eachTest((item) => planned.push(item.titlePath().join('.')));
  logSpecFile({ cid, planned });
}

/** Logs why a session could not be created. Only a reporter gets that error; no config hook does. */
export class SessionErrorReporter extends WDIOReporter {
  constructor(options: ConstructorParameters<typeof WDIOReporter>[0]) {
    // Prints nothing; without `stdout` the base class would create an empty log file.
    super({ ...options, stdout: true });
  }

  override onRunnerEnd({ cid, error }: RunnerStats): void {
    if (error) logSpecFile({ cid, error });
  }
}
