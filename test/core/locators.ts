import { driver } from '@wdio/globals';

export const ENTITY_ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

export type Scrollable = string | true;

const resourceId = (id: string) => `new UiSelector().resourceId(${JSON.stringify(id)})`;

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function byTestId(id: string): string {
  return driver.isIOS ? `~${id}` : `android=${resourceId(id)}`;
}

export function byTestIdPattern(pattern: string): string {
  return driver.isIOS
    ? `-ios predicate string:name MATCHES ${JSON.stringify(pattern)}`
    : `android=new UiSelector().resourceIdMatches(${JSON.stringify(pattern)})`;
}

export function byAnyTestId(ids: readonly string[]): string {
  return byTestIdPattern(`^(${ids.map(escapeRegex).join('|')})$`);
}

export function byEntityPrefix(prefix: string): string {
  return byTestIdPattern(`^${escapeRegex(prefix)}${ENTITY_ID}$`);
}

export function byText(text: string): string {
  return driver.isIOS
    ? `-ios predicate string:label == ${JSON.stringify(text)}`
    : `android=new UiSelector().text(${JSON.stringify(text)})`;
}

/** The scroll container: by testID, or (`true`) the first scrollable view on screen. */
export function byScrollable(scrollable: Scrollable): string {
  if (scrollable !== true) return byTestId(scrollable);
  return driver.isIOS
    ? '-ios class chain:**/XCUIElementTypeScrollView'
    : 'android=new UiSelector().scrollable(true)';
}

export async function testIdOf(element: WebdriverIO.Element): Promise<string> {
  return (await element.getAttribute(driver.isIOS ? 'name' : 'resource-id')) ?? '';
}

/**
 * Where a radio or checkbox keeps its state. On Android `checked` is reliable for both; `selected`
 * is set on radios only, so `isSelected()` / `toBeSelected()` misread checkboxes.
 */
export const checkedState: { attribute: string; on: string | RegExp } = driver.isIOS
  ? // React Native's accessibility value on iOS: the role, then the state, as in "radio button,
    // checked" or "radio button, unchecked" (the same for a checkbox).
    { attribute: 'value', on: /(^|, )checked$/ }
  : { attribute: 'checked', on: 'true' };

export async function isChecked(element: WebdriverIO.Element): Promise<boolean> {
  const value = (await element.getAttribute(checkedState.attribute)) ?? '';
  const { on } = checkedState;
  return typeof on === 'string' ? value === on : on.test(value);
}
