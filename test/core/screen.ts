import { Component, type ComponentOptions, type RootId } from '#core/component';

export interface ScreenOptions extends ComponentOptions {
  loading?: string | readonly string[];
  /** How long the loading indicators may stay up. Defaults to the global `waitforTimeout`. */
  loadingTimeout?: number;
}

export abstract class Screen extends Component {
  private readonly loadingIds: readonly string[];
  private readonly loadingTimeout: number | undefined;

  protected constructor(
    rootId: RootId,
    { loading = [], loadingTimeout, ...options }: ScreenOptions = {},
  ) {
    super(rootId, options);
    this.loadingIds = [loading].flat();
    this.loadingTimeout = loadingTimeout;
  }

  async waitForLoaded(): Promise<this> {
    for (const id of this.loadingIds) {
      await this.element(id).waitForDisplayed({
        reverse: true,
        timeout: this.loadingTimeout,
        timeoutMsg: `${this.toString()} is still loading`,
      });
    }
    return this.waitForDisplayed();
  }
}
