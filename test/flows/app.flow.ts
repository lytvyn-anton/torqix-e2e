import { driver } from '@wdio/globals';
import { platform } from '#core/platform/index';

/** Wipes the app's data (session, storage) and launches it, so a test starts from a first-run state. */
export async function resetApp(): Promise<void> {
  await platform().clearApp();
  await driver.activateApp(platform().appId());
}

/** Kills the app process and launches it again, keeping its data: proves what survives a cold start. */
export async function restartApp(): Promise<void> {
  const id = platform().appId();
  await driver.terminateApp(id);
  await driver.activateApp(id);
}
