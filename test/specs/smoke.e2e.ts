import { expect } from '@wdio/globals';
import { signIn } from '#flows/auth.flow';
import { homeScreen } from '#screens';

describe('Smoke', () => {
  it('signs in and lands on Home', async () => {
    await signIn();
    await expect(homeScreen.today.root).toBeDisplayed();
  });
});
