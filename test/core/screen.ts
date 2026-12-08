import { Component, type ComponentOptions, type RootId } from '#core/component';

export interface ScreenOptions extends ComponentOptions {
  loading?: string | readonly string[];
}

export abstract class Screen extends Component {
  private readonly loadingIds: readonly string[];

  protected constructor(rootId: RootId, { loading = [], ...options }: ScreenOptions = {}) {
    super(rootId, options);
    this.loadingIds = [loading].flat();
  }

  async waitForLoaded(): Promise<this> {
    for (const id of this.loadingIds) {
      await this.element(id).waitForDisplayed({ reverse: true, timeoutMsg: `${this} is still loading` });
    }
    return this.waitForDisplayed();
  }
}
