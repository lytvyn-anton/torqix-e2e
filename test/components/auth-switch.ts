import { Fragment, type ComponentOptions } from '#core/component';

/** The inline link that follows a prompt on the auth screens ("Don't have an account? <Sign up>"). */
export class AuthSwitch extends Fragment {
  constructor(
    private readonly actionId: string,
    options?: ComponentOptions,
  ) {
    super(options);
  }

  async follow(): Promise<void> {
    await this.tap(this.actionId);
  }
}
