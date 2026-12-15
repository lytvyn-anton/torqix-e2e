import { appendFileSync } from 'node:fs';
import WDIOReporter, { type RunnerStats } from '@wdio/reporter';

/**
 * How each spec file ended, one JSON object per line, joined by `cid` in scripts/report-summary.ts.
 * Allure only knows tests that started: a file whose session was never created, or that crashed
 * while loading, leaves no results there.
 */
export const specFilesLog = './logs/spec-files.ndjson';

export function logSpecFile(entry: {
  cid: string;
  exitCode?: number;
  specs?: string[];
  error?: string;
}): void {
  appendFileSync(specFilesLog, `${JSON.stringify(entry)}\n`);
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
