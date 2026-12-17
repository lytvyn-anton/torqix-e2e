import { Notice } from '#components/notice';
import { TextField } from '#components/text-field';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.auth.resetPassword;

class ResetPasswordScreen extends Screen {
  readonly password = new TextField(ids.input, {
    scrollable: testIds.auth.scroll,
    sensitive: true,
  });
  readonly invalidLink = new Notice(ids.invalidLink);

  constructor() {
    super(ids.screen, { loading: ids.loading, scrollable: testIds.auth.scroll });
  }

  get error(): ChainablePromiseElement {
    return this.element(ids.error);
  }

  async setNewPassword(password: string): Promise<void> {
    await this.password.fill(password);
    await this.tap(ids.submit);
  }
}

const callback = testIds.auth.authCallback;

class AuthCallbackScreen extends Screen {
  readonly invalidLink = new Notice(callback.invalidLink);

  constructor() {
    super(callback.invalidLink.root, { loading: callback.loading });
  }
}

export const resetPasswordScreen = new ResetPasswordScreen();
export const authCallbackScreen = new AuthCallbackScreen();
