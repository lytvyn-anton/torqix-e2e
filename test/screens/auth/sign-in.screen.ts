import { TextField } from '../../components/text-field';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.auth.signIn;
const scrollable = testIds.auth.scroll;

class SignInScreen extends Screen {
  readonly email = new TextField(ids.email, { scrollable });
  readonly password = new TextField(ids.password, { scrollable });

  constructor() {
    super(ids.screen, { scrollable });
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
    await this.tap(ids.switchPrompt);
  }

  async goToForgotPassword(): Promise<void> {
    await this.tap(ids.forgotPassword);
  }
}

export const signInScreen = new SignInScreen();
