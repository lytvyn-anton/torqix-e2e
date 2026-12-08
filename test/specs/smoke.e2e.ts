import { expect } from '@wdio/globals';
import LoginPage from '../pageobjects/login.page';

describe('Smoke', () => {
  it('launches the app and shows the login screen', async () => {
    await LoginPage.waitUntilVisible();
    await expect(await LoginPage.isVisible()).toBe(true);
  });
});
