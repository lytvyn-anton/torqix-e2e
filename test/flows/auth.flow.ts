import { platform } from '#core/platform/index';
import { Account } from '#data/account';
import { users, type Credentials } from '#data/users';
import { accountMenu, homeScreen, settingsScreen, signInScreen } from '#screens';

export async function signIn(credentials: Credentials = users.registered): Promise<void> {
  await signInScreen.waitForLoaded();
  await signInScreen.signIn(credentials.email, credentials.password);
  await homeScreen.waitForLoaded();
  await platform().dismissSignInPrompt();
}

/**
 * Signs in without the sign-in form, for tests that only need a signed-in app: through the e2e
 * session link, which only the builds from the app's build workflows accept. Start signed out.
 * Tests of signing in itself use `signIn`. A test that has set up its data through an `Account`
 * passes it on; its session is good for one sign-in.
 */
export async function signInBySession(account?: Account): Promise<void> {
  const { refreshToken } = account ?? (await Account.signIn());
  // The app must be up and signed out before it can follow the link.
  await signInScreen.waitForLoaded();
  // Each build variant has its own scheme, named after the last part of its app id.
  const variant = platform().appId().split('.').at(-1);
  // The driver's error quotes the command's arguments, so a failed call would put a token that is
  // still valid into the public job summary: replace the error, without keeping it as the cause.
  await platform()
    .openLink(`torqix-${variant}://e2e/session?token=${encodeURIComponent(refreshToken)}`)
    .catch(() => {
      throw new Error('Could not open the e2e session link.');
    });
  await homeScreen.waitForLoaded();
}

export async function signOut(): Promise<void> {
  await accountMenu.openSettings();
  await settingsScreen.waitForLoaded();
  await settingsScreen.requestSignOut();
  await settingsScreen.signOutSheet.confirm();
  await signInScreen.waitForDisplayed();
}
