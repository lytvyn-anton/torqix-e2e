import { $, $$, driver } from '@wdio/globals';
import {
  byAnyTestId,
  byEntityPrefix,
  byScrollable,
  byTestId,
  byText,
  testIdOf,
  type Scrollable,
} from '#core/locators';

export type RootId = string | readonly string[];

/** Swipes per direction before giving up on finding an element in a scroll container. */
const MAX_SWIPES = 10;

export interface ComponentOptions {
  scrollable?: Scrollable;
}

export abstract class Fragment {
  protected constructor(protected readonly options: ComponentOptions = {}) {}

  toString(): string {
    return this.constructor.name;
  }

  protected element(id: string): ChainablePromiseElement {
    return $(byTestId(id));
  }

  protected async reveal(id: string): Promise<WebdriverIO.Element> {
    const { scrollable } = this.options;
    if (scrollable && driver.isAndroid && !(await this.element(id).isDisplayed())) {
      await this.scrollTo(id, scrollable);
    }
    const target = await this.element(id);
    await target.waitForDisplayed({ timeoutMsg: `${id} is not displayed in ${this}` });
    return target;
  }

  /**
   * Swipes the container down, then up, until `id` is on screen: at most MAX_SWIPES each way, and
   * only while the container can still move. (UiScrollable.scrollIntoView is not used: on a
   * React Native list that re-renders while it scrolls it can run for minutes.)
   */
  private async scrollTo(id: string, scrollable: Scrollable): Promise<void> {
    const container = await $(byScrollable(scrollable));
    await container.waitForDisplayed({ timeoutMsg: `${this} has no scroll container to find ${id} in` });
    for (const direction of ['down', 'up'] as const) {
      for (let swipe = 0; swipe < MAX_SWIPES; swipe++) {
        const canScrollMore = await driver.execute('mobile: scrollGesture', {
          elementId: container.elementId,
          direction,
          percent: 0.6,
        });
        if (await this.element(id).isDisplayed()) return;
        if (!canScrollMore) break;
      }
    }
  }

  protected async tap(id: string): Promise<void> {
    await (await this.reveal(id)).click();
  }

  /**
   * Taps the inline link that follows a prompt ("Don't have an account? <Sign up>").
   * The app tags only the prompt text; the link is a sibling with no testID, so it is
   * addressed relative to the tagged element: just past its trailing edge, mid-height.
   */
  protected async tapTrailingLink(promptId: string): Promise<void> {
    const prompt = await this.reveal(promptId);
    const { x, y } = await prompt.getLocation();
    const { width, height } = await prompt.getSize();
    await driver
      .action('pointer')
      .move({ x: Math.round(x + width + height / 2), y: Math.round(y + height / 2) })
      .down()
      .up()
      .perform();
  }

  protected async type(id: string, value: string): Promise<void> {
    await (await this.reveal(id)).setValue(value);
  }

  protected async textOf(id: string): Promise<string> {
    return (await this.reveal(id)).getText();
  }

  protected async entityIdByText(prefix: string, text: string): Promise<string> {
    let found: string | undefined;
    await driver.waitUntil(
      async () => {
        for (const item of await $$(byEntityPrefix(prefix))) {
          if (await item.$(byText(text)).isExisting()) {
            found = (await testIdOf(item)).slice(prefix.length);
            return true;
          }
        }
        return false;
      },
      { timeoutMsg: `No "${prefix}<id>" item with text "${text}" in ${this}` },
    );
    return found!;
  }
}

export abstract class Component extends Fragment {
  protected constructor(
    readonly rootId: RootId,
    options?: ComponentOptions,
  ) {
    super(options);
  }

  get root(): ChainablePromiseElement {
    return typeof this.rootId === 'string' ? this.element(this.rootId) : $(byAnyTestId(this.rootId));
  }

  /** The root, scrolled into view first: for assertions on an element that may be below the fold. */
  revealed(): Promise<WebdriverIO.Element> {
    if (typeof this.rootId !== 'string') {
      throw new Error(`${this} has several possible roots; reveal one of them by its id`);
    }
    return this.reveal(this.rootId);
  }

  async waitForDisplayed(): Promise<this> {
    await this.root.waitForDisplayed({ timeoutMsg: `${this} is not displayed` });
    return this;
  }

  async waitForHidden(): Promise<void> {
    await this.root.waitForDisplayed({ reverse: true, timeoutMsg: `${this} is still displayed` });
  }

  isDisplayed(): Promise<boolean> {
    return this.root.isDisplayed();
  }

  override toString(): string {
    return `${this.constructor.name} [${[this.rootId].flat().join(' | ')}]`;
  }
}
