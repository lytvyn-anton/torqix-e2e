import { users, type Credentials } from '../data/users';
import { accountMenu, homeScreen, settingsScreen, signInScreen } from '../screens';

export async function signIn(credentials: Credentials = users.registered): Promise<void> {
  await signInScreen.waitForDisplayed();
  await signInScreen.signIn(credentials.email, credentials.password);
  await homeScreen.waitForLoaded();
}

export async function signOut(): Promise<void> {
  await accountMenu.openSettings();
  await settingsScreen.waitForLoaded();
  await settingsScreen.requestSignOut();
  await settingsScreen.signOutSheet.confirm();
  await signInScreen.waitForDisplayed();
}
