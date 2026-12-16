import { driver } from '@wdio/globals';
import { Fragment, type ComponentOptions } from '#core/component';

/**
 * The inline link that follows a prompt on the auth screens ("Don't have an account? <Sign up>").
 * The app tags only the prompt text; the link is a sibling with no testID, so it is addressed
 * relative to the tagged element: just past its trailing edge, mid-height.
 */
export class AuthSwitch extends Fragment {
  constructor(
    private readonly promptId: string,
    options?: ComponentOptions,
  ) {
    super(options);
  }

  async follow(): Promise<void> {
    const prompt = await this.reveal(this.promptId);
    const { x, y } = await prompt.getLocation();
    const { width, height } = await prompt.getSize();
    await driver
      .action('pointer')
      .move({ x: Math.round(x + width + height / 2), y: Math.round(y + height / 2) })
      .down()
      .up()
      .perform();
  }
}
