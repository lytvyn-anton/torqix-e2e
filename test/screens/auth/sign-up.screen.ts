import { TextField } from '../../components/text-field';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.auth.signUp;
const scrollable = testIds.auth.scroll;

class SignUpScreen extends Screen {
  readonly email = new TextField(ids.email, { scrollable });
  readonly password = new TextField(ids.password, { scrollable });

  constructor() {
    super(ids.screen, { scrollable });
  }

  get error(): ChainablePromiseElement {
    return this.element(ids.error);
  }

  get alreadyRegistered(): ChainablePromiseElement {
    return this.element(ids.alreadyRegistered);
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
    await this.tap(ids.switchPrompt);
  }
}

export const signUpScreen = new SignUpScreen();
