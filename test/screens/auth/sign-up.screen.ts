import { AuthSwitch } from '#components/auth-switch';
import { TextField } from '#components/text-field';
import { Component } from '#core/component';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.auth.signUp;
const scrollable = testIds.auth.scroll;

/**
 * "An account with this email already exists" with a sign-in link: a plain container View, which
 * XCUITest reports as not visible, so assert it with `expectDisplayed`, not `toBeDisplayed()`.
 */
class AlreadyRegisteredNotice extends Component {
  constructor() {
    super(ids.alreadyRegistered, { scrollable });
  }
}

class SignUpScreen extends Screen {
  readonly email = new TextField(ids.email, { scrollable, sensitive: true });
  readonly password = new TextField(ids.password, { scrollable, sensitive: true });
  readonly alreadyRegistered = new AlreadyRegisteredNotice();

  private readonly switchLink = new AuthSwitch(ids.switchPrompt, { scrollable });

  constructor() {
    super(ids.screen, { scrollable });
  }

  get error(): ChainablePromiseElement {
    return this.element(ids.error);
  }

  get confirmationNotice(): ChainablePromiseElement {
    return this.element(ids.confirmationNotice);
  }

  async signUp(email: string, password: string): Promise<void> {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit();
  }

  async submit(): Promise<void> {
    await this.tap(ids.submit);
  }

  async goToSignIn(): Promise<void> {
    await this.switchLink.follow();
  }
}

export const signUpScreen = new SignUpScreen();
