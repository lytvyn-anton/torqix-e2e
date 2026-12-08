import { expect } from '@wdio/globals';
import { signInScreen } from '../screens';

describe('Smoke', () => {
  it('launches the app on the sign-in screen', async () => {
    await signInScreen.waitForDisplayed();
    await expect(signInScreen.email.root).toBeDisplayed();
  });
});
