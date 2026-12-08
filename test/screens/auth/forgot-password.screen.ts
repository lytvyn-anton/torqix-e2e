import { Notice } from '../../components/notice';
import { TextField } from '../../components/text-field';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.auth.forgotPassword;
const scrollable = testIds.auth.scroll;

class ForgotPasswordScreen extends Screen {
  readonly email = new TextField(ids.email, { scrollable });
  readonly sent = new Notice(ids.sent);

  constructor() {
    super(ids.screen, { scrollable });
  }

  get error(): ChainablePromiseElement {
    return this.element(ids.error);
  }

  async requestReset(email: string): Promise<void> {
    await this.email.fill(email);
    await this.tap(ids.submit);
  }

  async resend(): Promise<void> {
    await this.tap(ids.resend);
  }
}

export const forgotPasswordScreen = new ForgotPasswordScreen();
