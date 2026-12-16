import { driver } from '@wdio/globals';

/** The app under test from the session's capabilities: its package on Android, its bundle id on iOS. */
export function appIdFrom(capability: 'appPackage' | 'bundleId'): string {
  const id = (driver.capabilities as Record<string, unknown>)[capability];
  if (typeof id !== 'string') {
    throw new Error(
      `The session did not report ${capability}; cannot tell which app is under test.`,
    );
  }
  return id;
}
