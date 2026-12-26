import { $, $$, driver } from '@wdio/globals';
import {
  byAnyTestId,
  byEntityPrefix,
  byScrollable,
  byTestId,
  testIdOf,
  type Scrollable,
} from '#core/locators';
import { platform } from '#core/platform/index';
import { hidden, step } from '#core/report';

export type RootId = string | readonly string[];

/** Whether `element` is on screen; what "displayed" means differs per platform. */
export function isOnScreen(element: WebdriverIO.Element): Promise<boolean> {
  return platform().isOnScreen(element);
}

/** Swipes per direction before giving up on finding an element in a scroll container. */
const MAX_SWIPES = 10;

export interface ComponentOptions {
  scrollable?: Scrollable;
  /** Typed values are logged as *** in the report steps: for passwords and the test account's email. */
  sensitive?: boolean;
}

export abstract class Fragment {
  protected constructor(protected readonly options: ComponentOptions = {}) {}

  toString(): string {
    return this.constructor.name;
  }

  protected element(id: string): ChainablePromiseElement {
    return $(byTestId(id));
  }

  protected reveal(id: string): Promise<WebdriverIO.Element> {
    return step(`Find ${id} in ${this.toString()}`, () => this.revealElement(id));
  }

  private async revealElement(id: string): Promise<WebdriverIO.Element> {
    const { scrollable } = this.options;
    if (scrollable && !(await this.element(id).isDisplayed())) {
      await this.scrollTo(id, scrollable);
    }
    const target = await this.element(id);
    await target.waitForDisplayed({ timeoutMsg: `${id} is not displayed in ${this.toString()}` });
    return target;
  }

  /**
   * Whether `id` is anywhere in the scroll container: on screen now, or after scrolling through all
   * of it. For asserting that something is not rendered: an element below the fold is not displayed
   * either, so a plain `not.toBeDisplayed()` would pass for it.
   */
  protected async isReachable(id: string): Promise<boolean> {
    const { scrollable } = this.options;
    if (scrollable && !(await this.element(id).isDisplayed())) {
      await this.scrollTo(id, scrollable);
    }
    return this.element(id).isDisplayed();
  }

  /**
   * Swipes the container down, then up, until `id` is on screen: at most MAX_SWIPES each way, and
   * only while the container can still move. (UiScrollable.scrollIntoView is not used: on a
   * React Native list that re-renders while it scrolls it can run for minutes.)
   */
  private async scrollTo(id: string, scrollable: Scrollable): Promise<void> {
    const container = await $(byScrollable(scrollable));
    // Existence, not display: XCUITest can report a React Native container as not visible.
    await container.waitForExist({
      timeoutMsg: `${this.toString()} has no scroll container to find ${id} in`,
    });
    for (const direction of ['down', 'up'] as const) {
      let moved = true;
      for (let swipe = 0; swipe < MAX_SWIPES; swipe++) {
        // Before every swipe: one that starts on a text field focuses it and brings the keyboard
        // up, and the next one then types with the key it starts on.
        const hadKeyboard = await this.dismissKeyboard(scrollable);
        // The keyboard may have been all that covered the element.
        if (hadKeyboard && (await this.element(id).isDisplayed())) return;
        if (!moved && !hadKeyboard) break;
        moved = await platform().scroll(container, direction);
        if (await this.element(id).isDisplayed()) return;
      }
    }
  }

  /** Puts away an on-screen keyboard over the scroll container (iOS); tells whether there was one. */
  protected async dismissKeyboard(scrollable: Scrollable): Promise<boolean> {
    return platform().dismissKeyboard(byScrollable(scrollable), this.toString());
  }

  protected tap(id: string): Promise<void> {
    return step(`Tap ${id} in ${this.toString()}`, async () => {
      await (await this.revealElement(id)).click();
    });
  }

  protected type(id: string, value: string): Promise<void> {
    const shown = this.options.sensitive ? hidden : `"${value}"`;
    return step(`Type ${shown} into ${id} in ${this.toString()}`, async () => {
      await platform().type(await this.revealElement(id), value, `${id} in ${this.toString()}`);
    });
  }

  protected async entityIdByText(prefix: string, text: string): Promise<string> {
    return driver.waitUntil(
      async () => {
        for (const item of await $$(byEntityPrefix(prefix))) {
          if (await platform().showsText(item, text)) {
            return (await testIdOf(item)).slice(prefix.length);
          }
        }
        return false;
      },
      { timeoutMsg: `No "${prefix}<id>" item with text "${text}" in ${this.toString()}` },
    );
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
    return typeof this.rootId === 'string'
      ? this.element(this.rootId)
      : $(byAnyTestId(this.rootId));
  }

  /** The root, scrolled into view first: for assertions on an element that may be below the fold. */
  revealed(): Promise<WebdriverIO.Element> {
    if (typeof this.rootId !== 'string') {
      throw new Error(
        `${this.toString()} has several possible roots; reveal one of them by its id`,
      );
    }
    return this.reveal(this.rootId);
  }

  /** `timeout` defaults to the global `waitforTimeout`. */
  async waitForDisplayed({ timeout }: { timeout?: number } = {}): Promise<this> {
    await driver.waitUntil(() => this.isDisplayed(), {
      timeout,
      timeoutMsg: `${this.toString()} is not displayed`,
    });
    return this;
  }

  async waitForHidden(): Promise<void> {
    await driver.waitUntil(async () => !(await this.isDisplayed()), {
      timeoutMsg: `${this.toString()} is still displayed`,
    });
  }

  /** Whether `text` is one of the texts shown inside the root. */
  async shows(text: string): Promise<boolean> {
    return platform().showsText(await this.root, text);
  }

  /** Whether the root is on screen. */
  async isDisplayed(): Promise<boolean> {
    return isOnScreen(await this.root);
  }

  override toString(): string {
    return `${this.constructor.name} [${[this.rootId].flat().join(' | ')}]`;
  }
}
