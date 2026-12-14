import { expectDisplayed } from '#core/matchers';
import { signIn } from '#flows/auth.flow';
import { homeScreen } from '#screens';

describe('Smoke', () => {
  it('signs in and lands on Home', async () => {
    await signIn();
    await expectDisplayed(homeScreen.today);
  });
});
