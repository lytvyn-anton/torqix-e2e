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

/** The part of the window the iOS on-screen keyboard covers; undefined when it is not on screen. */
async function iosKeyboardRect(): Promise<(Size & { x: number; y: number }) | undefined> {
  const keyboard = await $('-ios class chain:**/XCUIElementTypeKeyboard');
  if (!(await keyboard.isExisting())) return undefined;
  // It can go between the two calls. With a hardware keyboard it exists below the window's edge.
  const rect = await driver.getElementRect(keyboard.elementId).catch(() => undefined);
  return rect && overlapsWindow(rect, await windowSize()) ? rect : undefined;
}

/** A WebDriver "stale element reference": the element left the screen after it was found. */
function goneIfStale(error: unknown): false {
  if (error instanceof Error && error.name === 'stale element reference') return false;
  throw error;
}

/**
 * Whether `element` is on screen. Android: the driver's own `displayed`. iOS: XCUITest reports a
 * non-accessible container (a screen root, a card, a sheet, a loading view) as not visible even when
 * it fills the screen, so there it counts as displayed when it exists and its frame overlaps the window.
 */
export async function isOnScreen(element: WebdriverIO.Element): Promise<boolean> {
  // Android: an element that goes between the lookup and this call (a loading view) is not on screen.
  if (!driver.isIOS) return element.isDisplayed().catch(goneIfStale);
  if (!(await element.isExisting())) return false;
  // The element can go between the two calls (a screen being replaced).
  const rect = await driver.getElementRect(element.elementId).catch(() => undefined);
  return rect !== undefined && overlapsWindow(rect, await windowSize());
}

/** Swipes per direction before giving up on finding an element in a scroll container. */
const MAX_SWIPES = 10;

/** Distance from the container's left edge of the tap that closes the keyboard: inside its margin. */
const KEYBOARD_DISMISS_INSET = 8;

/** Times `type` types a value on iOS before it gives up on the field taking it. */
const TYPE_ATTEMPTS = 3;

/**
 * Whether an iOS text field holds `expected`. A secure field reports one bullet per character, so
 * only its length can be compared. An empty field reports its placeholder, so empty is not checked.
 */
async function holds(field: WebdriverIO.Element, expected: string): Promise<boolean> {
  if (expected === '') return true;
  const actual = (await field.getAttribute('value')) ?? '';
  if ((await field.getTagName()) === 'XCUIElementTypeSecureTextField') {
    return actual.length === expected.length;
  }
  return actual === expected;
}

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
    await this.dismissKeyboard(scrollable);
    for (const direction of ['down', 'up'] as const) {
      for (let swipe = 0; swipe < MAX_SWIPES; swipe++) {
        const moved = await scroll(container, direction);
        if (await this.element(id).isDisplayed()) return;
        if (!moved) break;
      }
    }
  }

  /**
   * iOS: puts the on-screen keyboard away. It covers the lower half of the container, where a
   * scroll gesture starts, so the swipe landed on the keys and nothing moved. The number pad has no
   * Done key (`hideKeyboard` fails on it): tap the container's empty left margin, as a user would.
   */
  protected async dismissKeyboard(scrollable: Scrollable): Promise<void> {
    if (!driver.isIOS) return;
    const keyboard = await iosKeyboardRect();
    if (!keyboard) return;
    const container = await $(byScrollable(scrollable));
    const { x, y, height } = await driver.getElementRect(container.elementId);
    await driver
      .action('pointer')
      .move({
        x: Math.round(x + KEYBOARD_DISMISS_INSET),
        y: Math.round((y + Math.min(y + height, keyboard.y)) / 2),
      })
      .down()
      .up()
      .perform();
    await driver.waitUntil(async () => !(await iosKeyboardRect()), {
      timeoutMsg: `The keyboard stayed open over ${this.toString()}`,
    });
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
    if (!driver.isIOS) {
      await field.setValue(value);
      return;
    }
    // XCUITest drops characters now and then, even into a focused field with the keyboard up
    // ("anton" arrived as "aton", "anlitvin" for "antonlitvin"), so a wrong email or password
    // reached the backend. A busy simulator can also lose the tap that focuses the field. Read the
    // field back and type again: setValue focuses the field if needed and clears it first.
    for (let attempt = 1; ; attempt++) {
      await field.setValue(value);
      if (await holds(field, value)) return;
      if (attempt === TYPE_ATTEMPTS) {
        // Lengths only: the value may be a password or the test account's email.
        throw new Error(
          `${id} in ${this.toString()} did not take the typed text after ${TYPE_ATTEMPTS} attempts ` +
            `(${value.length} characters typed, ${(await field.getAttribute('value'))?.length ?? 0} in the field)`,
        );
      }
    }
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

  /** Whether the root is on screen. */
  async isDisplayed(): Promise<boolean> {
    return isOnScreen(await this.root);
  }

  override toString(): string {
    return `${this.constructor.name} [${[this.rootId].flat().join(' | ')}]`;
  }
}
