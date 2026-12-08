import { $ } from '@wdio/globals';

// Replace with the real testID once it is confirmed in Appium Inspector
// (see "Finding locators" in the README). Do not guess it.
const LOGIN_SCREEN_ID = '';

class LoginPage {
  // React Native maps `testID` to the Android resource-id. UiSelector matches
  // it exactly; the plain `id` strategy would prepend the app package.
  private get root(): ChainablePromiseElement {
    if (!LOGIN_SCREEN_ID) {
      throw new Error('LOGIN_SCREEN_ID is not set in test/pageobjects/login.page.ts');
    }
    return $(`android=new UiSelector().resourceId("${LOGIN_SCREEN_ID}")`);
  }

  async waitUntilVisible(): Promise<void> {
    await this.root.waitForDisplayed({
      timeoutMsg: 'Login screen did not become visible after launch',
    });
  }

  async isVisible(): Promise<boolean> {
    return this.root.isDisplayed();
  }
}

export default new LoginPage();
