import { AuthSwitch } from '#components/auth-switch';
import { TextField } from '#components/text-field';
import { timeouts } from '#config/timeouts';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.auth.signIn;
const scrollable = testIds.auth.scroll;

class SignInScreen extends Screen {
  readonly email = new TextField(ids.email, { scrollable, sensitive: true });
  readonly password = new TextField(ids.password, { scrollable, sensitive: true });

  private readonly switchLink = new AuthSwitch(ids.switchAction, { scrollable });

  constructor() {
    // On a cold start the app shows only this spinner until it has restored the stored session (or
    // found none), so a loaded sign-in screen means "signed out", not "not signed in yet".
    // The first start on a fresh emulator can take longer than the default wait.
    super(ids.screen, {
      loading: testIds.app.resolving,
      loadingTimeout: timeouts.screenLoad,
      scrollable,
    });
  }

  get error(): ChainablePromiseElement {
    return this.element(ids.error);
  }

  async signIn(email: string, password: string): Promise<void> {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit();
  }

  async submit(): Promise<void> {
    await this.tap(ids.submit);
  }

  async goToSignUp(): Promise<void> {
    await this.switchLink.follow();
  }

  async goToForgotPassword(): Promise<void> {
    await this.tap(ids.forgotPassword);
  }
}

export const signInScreen = new SignInScreen();
