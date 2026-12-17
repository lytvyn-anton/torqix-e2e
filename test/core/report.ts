import { step as allureStep } from '@wdio/allure-reporter';
import { qase } from 'wdio-qase-reporter';

/** What a step shows instead of a typed value that must not reach a report. */
export const hidden = '***';

/**
 * Runs `body` as a named step in both the Allure report and the Qase result, so a failure shows
 * what the test was doing. Keep secrets out of `name`: use `hidden` for them.
 */
export function step<T>(name: string, body: () => Promise<T>): Promise<T> {
  return allureStep(name, async () => {
    // `qase.step` does not hand the result back.
    let result!: T;
    await qase.step(name, async () => {
      result = await body();
    });
    return result;
  });
}
