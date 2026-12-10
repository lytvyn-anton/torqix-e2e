import { expect } from '@wdio/globals';
import { checkedState } from '#core/locators';

/** Asserts (with retries) that a radio, chip or checkbox is on, or with `checked = false` off. */
export async function expectChecked(element: WebdriverIO.Element | ChainablePromiseElement, checked = true): Promise<void> {
  const { attribute, on } = checkedState;
  await (checked
    ? expect(element).toHaveAttribute(attribute, on)
    : expect(element).not.toHaveAttribute(attribute, on));
}
