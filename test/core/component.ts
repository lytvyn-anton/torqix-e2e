import { $, $$, driver } from '@wdio/globals';
import {
  byAnyTestId,
  byEntityPrefix,
  byTestId,
  byTestIdScrolledIntoView,
  byText,
  testIdOf,
  type Scrollable,
} from '#core/locators';

export type RootId = string | readonly string[];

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
      await $(byTestIdScrolledIntoView(id, scrollable)).waitForExist({
        timeoutMsg: `${id} was not found by scrolling ${this}`,
      });
    }
    const target = await this.element(id);
    await target.waitForDisplayed({ timeoutMsg: `${id} is not displayed in ${this}` });
    return target;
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
