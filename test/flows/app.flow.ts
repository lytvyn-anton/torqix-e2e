import { driver } from '@wdio/globals';

/** The app under test as the session reported it: its package on Android, its bundle id on iOS. */
export function appId(): string {
  const capability = driver.isIOS ? 'bundleId' : 'appPackage';
  const id = (driver.capabilities as Record<string, unknown>)[capability];
  if (typeof id !== 'string') {
    throw new Error(`The session did not report ${capability}; cannot tell which app is under test.`);
  }
  return id;
}

/** Wipes the app's data (session, storage) and launches it, so a test starts from a first-run state. Android only. */
export async function resetApp(): Promise<void> {
  const id = appId();
  await driver.execute('mobile: clearApp', { appId: id });
  await driver.activateApp(id);
}

/** Kills the app process and launches it again, keeping its data: proves what survives a cold start. */
export async function restartApp(): Promise<void> {
  const id = appId();
  await driver.terminateApp(id);
  await driver.activateApp(id);
}
