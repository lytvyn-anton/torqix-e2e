import { driver } from '@wdio/globals';
import { Component, isOnScreen, type ComponentOptions, type RootId } from '#core/component';
import { step } from '#core/report';

export interface LoadingOptions extends ComponentOptions {
  /** testIDs of its loading indicators. */
  loading?: string | readonly string[];
  /** How long it may take to open and load. Defaults to the global `waitforTimeout`. */
  loadingTimeout?: number;
}

/** A screen or a part of one that shows a loading indicator before its content. */
export abstract class LoadingComponent extends Component {
  private readonly loadingIds: readonly string[];
  private readonly loadingTimeout: number | undefined;

  protected constructor(
    rootId: RootId,
    { loading = [], loadingTimeout, ...options }: LoadingOptions = {},
  ) {
    super(rootId, options);
    this.loadingIds = [loading].flat();
    this.loadingTimeout = loadingTimeout;
  }

  /**
   * Waits until it has opened and finished loading, both within one `loadingTimeout`.
   * The first wait needs a positive sign (the root or a loading indicator): right after the tap that
   * opens a screen neither is there yet, and "no indicator" alone would pass for "loaded".
   */
  waitForLoaded(): Promise<this> {
    return step(`Wait for ${this.toString()} to load`, () => this.waitUntilLoaded());
  }

  private async waitUntilLoaded(): Promise<this> {
    const timeout = this.loadingTimeout ?? driver.options.waitforTimeout ?? 0;
    const deadline = Date.now() + timeout;
    await driver.waitUntil(async () => (await this.isDisplayed()) || (await this.isLoading()), {
      timeout,
      timeoutMsg: `${this.toString()} did not open`,
    });
    // Root first: an indicator that appears between the two checks is then still seen.
    await driver.waitUntil(async () => (await this.isDisplayed()) && !(await this.isLoading()), {
      timeout: Math.max(deadline - Date.now(), 1),
      timeoutMsg: `${this.toString()} is still loading`,
    });
    return this;
  }

  private async isLoading(): Promise<boolean> {
    for (const id of this.loadingIds) {
      if (await isOnScreen(await this.element(id))) return true;
    }
    return false;
  }
}
