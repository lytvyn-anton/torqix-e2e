import { $, driver } from '@wdio/globals';
import { users, type Credentials } from '#data/users';
import { accountMenu, homeScreen, settingsScreen, signInScreen } from '#screens';

/**
 * iOS AutoFill's "Save Password?" sheet, shown over Home after a sign-in once the app has an
 * application-identifier (any signed build). It is part of the app's own element tree. There is
 * no supported switch to turn it off on a simulator, so it is dismissed here. English labels: the
 * simulators run in English.
 */
const savePasswordNotNow =
  '-ios class chain:**/XCUIElementTypeSheet[`name == "Save Password?"`]/**/XCUIElementTypeButton[`name == "Not Now"`]';

/**
 * How long to wait for the sheet after Home is up. Usually a moment, but the first sign-in on a
 * freshly booted simulator (every CI run) took longer than 5 s.
 */
const SAVE_PASSWORD_WAIT = 20_000;

export async function signIn(credentials: Credentials = users.registered): Promise<void> {
  await signInScreen.waitForDisplayed();
  await signInScreen.signIn(credentials.email, credentials.password);
  await homeScreen.waitForLoaded();
  if (driver.isIOS) await dismissSavePassword();
}

export async function signOut(): Promise<void> {
  await accountMenu.openSettings();
  await settingsScreen.waitForLoaded();
  await settingsScreen.requestSignOut();
  await settingsScreen.signOutSheet.confirm();
  await signInScreen.waitForDisplayed();
}

async function dismissSavePassword(): Promise<void> {
  const notNow = $(savePasswordNotNow);
  try {
    await notNow.waitForDisplayed({ timeout: SAVE_PASSWORD_WAIT });
  } catch {
    return; // Not offered this time (AutoFill off, or the password is saved already).
  }
  // A tap while the sheet is still sliding in does not land, so tap again until it is gone.
  await driver.waitUntil(
    async () => {
      if (!(await notNow.isDisplayed())) return true;
      await notNow.click().catch(() => undefined);
      return false;
    },
    { interval: 1_000, timeoutMsg: 'The "Save Password?" sheet stayed open' },
  );
}
