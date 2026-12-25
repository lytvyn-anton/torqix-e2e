import { driver, expect } from '@wdio/globals';
import { isDeepStrictEqual } from 'node:util';
import type { Component } from '#core/component';
import { checkedState } from '#core/locators';

/** Asserts (with retries) that a radio, chip or checkbox is on, or with `checked = false` off. */
export async function expectChecked(
  element: WebdriverIO.Element | ChainablePromiseElement,
  checked = true,
): Promise<void> {
  const { attribute, on } = checkedState;
  await (checked
    ? expect(element).toHaveAttribute(attribute, on)
    : expect(element).not.toHaveAttribute(attribute, on));
}

/**
 * Asserts (with retries) that a component (a screen, card or sheet) is on screen, or with
 * `displayed = false` that it is not. Use it instead of `toBeDisplayed()` on a component's root:
 * it goes through `Component.isDisplayed()`, which also holds on iOS.
 */
export async function expectDisplayed(component: Component, displayed = true): Promise<void> {
  await (displayed ? component.waitForDisplayed() : component.waitForHidden());
}

/** Asserts (with retries) that a component shows `text`, for a text without a testID of its own. */
export async function expectToShow(component: Component, text: string): Promise<void> {
  await driver.waitUntil(() => component.shows(text), {
    timeoutMsg: `${component.toString()} does not show "${text}"`,
  });
}

/**
 * Asserts (with retries) what `read` returns, for data in the backend: the app can show a change
 * before the backend has it.
 */
export async function expectEventually<T>(read: () => Promise<T>, expected: T): Promise<void> {
  let actual = await read();
  await driver
    .waitUntil(
      async () => isDeepStrictEqual(actual, expected) || ((actual = await read()), false),
      { interval: 1_000 },
    )
    .catch(() => undefined); // The matcher below reports the difference.
  expect(actual).toEqual(expected);
}
