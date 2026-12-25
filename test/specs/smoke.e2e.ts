import { expect } from '@wdio/globals';
import { qase } from 'wdio-qase-reporter';
import { expectDisplayed } from '#core/matchers';
import { users } from '#data/users';
import { resetApp } from '#flows/app.flow';
import { signIn } from '#flows/auth.flow';
import { accountMenu, homeScreen, settingsScreen, signInScreen } from '#screens';

describe('Smoke', () => {
  beforeEach(async () => {
    await resetApp();
  });

  it(qase([4, 57], 'Sign in with valid credentials'), async () => {
    await signIn();

    await expectDisplayed(homeScreen);
    await expectDisplayed(signInScreen, false);

    await accountMenu.openSettings();
    await settingsScreen.waitForLoaded();
    // The label wraps the address in a localised sentence ("Signed in as ..."), so match the address only.
    await expect(settingsScreen.accountEmail).toHaveText(
      expect.stringContaining(users.registered.email),
    );
  });
});
