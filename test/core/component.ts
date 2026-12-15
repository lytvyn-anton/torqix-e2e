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

interface Size {
  width: number;
  height: number;
}

let knownWindow: { sessionId: string; size: Size } | undefined;

/** The device window, read once per session. */
async function windowSize(): Promise<Size> {
  if (knownWindow?.sessionId !== driver.sessionId) {
    knownWindow = { sessionId: driver.sessionId, size: await driver.getWindowSize() };
  }
  return knownWindow.size;
}

/**
 * Scrolls the container by about half its height towards `direction` (`down` brings lower content
 * into view) and tells whether it moved. UiAutomator2 reports that itself. XCUITest does not, so
 * on iOS the page source before and after the gesture is compared: unchanged means the end.
 */
async function scroll(container: WebdriverIO.Element, direction: 'down' | 'up'): Promise<boolean> {
  if (!driver.isIOS) {
    return driver.execute<boolean, [object]>('mobile: scrollGesture', {
      elementId: container.elementId,
      direction,
      percent: 0.6,
    });
  }
  const before = await driver.getPageSource();
  await driver.execute('mobile: scroll', {
    elementId: container.elementId,
    direction,
    distance: 0.6,
  });
  return (await driver.getPageSource()) !== before;
}

function overlapsWindow(
  { x, y, width, height }: Size & { x: number; y: number },
  window: Size,
): boolean {
  return (
    width > 0 &&
    height > 0 &&
    x < window.width &&
    y < window.height &&
    x + width > 0 &&
    y + height > 0
  );
}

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
    if (scrollable && !(await this.element(id).isDisplayed())) {
      await this.scrollTo(id, scrollable);
    }
    const target = await this.element(id);
    await target.waitForDisplayed({ timeoutMsg: `${id} is not displayed in ${this.toString()}` });
    return target;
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
      for (let swipe = 0; swipe < MAX_SWIPES; swipe++) {
        const moved = await scroll(container, direction);
        if (await this.element(id).isDisplayed()) return;
        if (!moved) break;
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
    const field = await this.reveal(id);
    if (driver.isIOS) {
      // Focus first and wait for the keyboard: typed straight into an unfocused field, the
      // second character was lost while the keyboard came up ("anton" arrived as "aton").
      await field.click();
      await driver.waitUntil(() => driver.isKeyboardShown(), {
        timeoutMsg: `No keyboard for ${id} in ${this.toString()}`,
      });
    }
    await field.setValue(value);
  }

  protected async textOf(id: string): Promise<string> {
    return (await this.reveal(id)).getText();
  }

  protected async entityIdByText(prefix: string, text: string): Promise<string> {
    return driver.waitUntil(
      async () => {
        for (const item of await $$(byEntityPrefix(prefix))) {
          if (await item.$(byText(text)).isExisting()) {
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

  async waitForDisplayed(): Promise<this> {
    await driver.waitUntil(() => this.isDisplayed(), {
      timeoutMsg: `${this.toString()} is not displayed`,
    });
    return this;
  }

  async waitForHidden(): Promise<void> {
    await driver.waitUntil(async () => !(await this.isDisplayed()), {
      timeoutMsg: `${this.toString()} is still displayed`,
    });
  }

  /**
   * Whether the root is on screen. Android: the driver's own `displayed`. iOS: XCUITest reports a
   * non-accessible container (a screen root, a card, a sheet) as not visible even when it fills the
   * screen, so there the root counts as displayed when it exists and its frame overlaps the window.
   */
  async isDisplayed(): Promise<boolean> {
    const root = await this.root;
    if (!driver.isIOS) return root.isDisplayed();
    if (!(await root.isExisting())) return false;
    // The element can go between the two calls (a screen being replaced).
    const rect = await driver.getElementRect(root.elementId).catch(() => undefined);
    return rect !== undefined && overlapsWindow(rect, await windowSize());
  }

  override toString(): string {
    return `${this.constructor.name} [${[this.rootId].flat().join(' | ')}]`;
  }
}
