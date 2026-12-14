import { expect } from '@wdio/globals';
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
