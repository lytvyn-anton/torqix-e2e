import { expect } from '@wdio/globals';
import { expectDisplayed } from '#core/matchers';
import { qase } from 'wdio-qase-reporter';
import { step } from '#core/report';
import { passwordOfLength, passwordRules } from '#data/passwords';
import { signUpPassword, users } from '#data/users';
import { resetApp, restartApp } from '#flows/app.flow';
import { signInBySession, signOut } from '#flows/auth.flow';
import {
  accountMenu,
  forgotPasswordScreen,
  homeScreen,
  settingsScreen,
  signInScreen,
  signUpScreen,
} from '#screens';

type Field = ChainablePromiseElement;

/**
 * Asserts which validation messages are shown. Messages expected to be present are awaited first:
 * that proves validation has run, so the "absent" checks that follow cannot pass merely because
 * they were evaluated before the form re-rendered.
 */
async function expectShown(expected: ReadonlyArray<readonly [Field, boolean]>): Promise<void> {
  for (const [field] of expected.filter(([, shown]) => shown)) {
    await expect(field).toBeDisplayed();
  }
  for (const [field] of expected.filter(([, shown]) => !shown)) {
    await expect(field).not.toBeDisplayed();
  }
}

/** Opens an empty sign-up form in a signed-out app. */
async function openSignUp(): Promise<void> {
  await resetApp();
  await signInScreen.waitForLoaded();
  await signInScreen.goToSignUp();
  await signUpScreen.waitForDisplayed();
}

// Signing in with valid credentials (Qase 4) is the smoke test: smoke.e2e.ts, also part of this suite.
describe('Auth', () => {
  describe('Sign up', () => {
    beforeEach(openSignUp);

    it(qase(2, 'Sign up with an already registered email'), async () => {
      await signUpScreen.signUp(users.registered.email, signUpPassword);

      await expectDisplayed(signUpScreen.alreadyRegistered);
      await expect(signUpScreen.confirmationNotice).not.toBeDisplayed();
    });

    it(
      qase(3, 'Sign up validation: empty, invalid email, short and too long password'),
      async () => {
        const { minLength, maxLength } = passwordRules;
        // Registered already: if the app ever stops rejecting one of these passwords, the sign-up it
        // sends creates no account.
        const validEmail = users.registered.email;
        // Where the password is acceptable, the email is deliberately malformed so the form is
        // still rejected and no account is created by a boundary check.
        const invalidEmail = 'not-an-email';

        const scenarios = [
          { name: 'empty fields', email: '', password: '', emailError: true, passwordError: true },
          {
            name: 'invalid email',
            email: invalidEmail,
            password: passwordOfLength(minLength),
            emailError: true,
            passwordError: false,
          },
          {
            name: `password one short of the minimum (${minLength - 1})`,
            email: validEmail,
            password: passwordOfLength(minLength - 1),
            emailError: false,
            passwordError: true,
          },
          {
            name: `password at the minimum (${minLength})`,
            email: invalidEmail,
            password: passwordOfLength(minLength),
            emailError: true,
            passwordError: false,
          },
          {
            name: `password at the maximum (${maxLength})`,
            email: invalidEmail,
            password: passwordOfLength(maxLength),
            emailError: true,
            passwordError: false,
          },
          {
            name: `password one over the maximum (${maxLength + 1})`,
            email: validEmail,
            password: passwordOfLength(maxLength + 1),
            emailError: false,
            passwordError: true,
          },
        ];

        for (const [index, scenario] of scenarios.entries()) {
          const { name, email, password, emailError, passwordError } = scenario;
          await step(name, async () => {
            // A fresh form each time: messages stay up until the next submit, so one left from the
            // previous scenario would pass for this one's.
            if (index > 0) await openSignUp();
            await signUpScreen.email.fill(email);
            await signUpScreen.password.fill(password);
            await signUpScreen.submit();

            await expectShown([
              [signUpScreen.email.error, emailError],
              [signUpScreen.password.error, passwordError],
            ]);
            await expect(signUpScreen.confirmationNotice).not.toBeDisplayed();
          });
        }
      },
    );
  });

  describe('Sign in', () => {
    beforeEach(async () => {
      await resetApp();
      await signInScreen.waitForLoaded();
    });

    it(qase(5, 'Sign in with wrong password'), async () => {
      const { email, password } = users.registered;

      await signInScreen.signIn(email, `${password}-wrong`);

      await expect(signInScreen.error).toBeDisplayed();
      await expectDisplayed(signInScreen);
      await expectDisplayed(homeScreen, false);
    });

    it(qase(6, 'Sign in validation for empty fields'), async () => {
      const { email, password } = users.registered;
      const scenarios = [
        {
          name: 'both fields empty',
          email: '',
          password: '',
          emailError: true,
          passwordError: true,
        },
        { name: 'password empty', email, password: '', emailError: false, passwordError: true },
        { name: 'email empty', email: '', password, emailError: true, passwordError: false },
      ];

      for (const scenario of scenarios) {
        await step(scenario.name, async () => {
          await signInScreen.email.fill(scenario.email);
          await signInScreen.password.fill(scenario.password);
          await signInScreen.submit();

          await expectShown([
            [signInScreen.email.error, scenario.emailError],
            [signInScreen.password.error, scenario.passwordError],
          ]);
          await expect(signInScreen.error).not.toBeDisplayed();
          await expectDisplayed(homeScreen, false);
        });
      }
    });
  });

  describe('Forgot password', () => {
    // Opening the form only: submitting it would send a real email to the account.
    it(qase(58, 'Forgot password form opens from sign-in'), async () => {
      await resetApp();
      await signInScreen.waitForLoaded();
      await signInScreen.goToForgotPassword();

      await forgotPasswordScreen.waitForLoaded();
      await expectDisplayed(forgotPasswordScreen.email);
      await expectDisplayed(forgotPasswordScreen.sent, false);
    });
  });

  describe('Sign out', () => {
    beforeEach(async () => {
      await resetApp();
      await signInBySession();
    });

    it(qase(10, 'Sign out'), async () => {
      await signOut();
      await expectDisplayed(signInScreen);

      // The session is gone for good, not just hidden: a cold start must not restore it.
      await restartApp();
      await signInScreen.waitForLoaded();
      await expectDisplayed(homeScreen, false);
    });

    it(qase(11, 'Sign out can be cancelled'), async () => {
      await accountMenu.openSettings();
      await settingsScreen.waitForLoaded();
      await settingsScreen.requestSignOut();

      await settingsScreen.signOutSheet.keepGoing();

      await expectDisplayed(settingsScreen.signOutSheet, false);
      await expectDisplayed(settingsScreen);
      await expectDisplayed(signInScreen, false);
    });
  });
});
