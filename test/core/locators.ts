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

export function byTestIdScrolledIntoView(id: string, scrollable: Scrollable): string {
  const container = scrollable === true ? 'new UiSelector().scrollable(true)' : resourceId(scrollable);
  return `android=new UiScrollable(${container}).scrollIntoView(${resourceId(id)})`;
}

export async function testIdOf(element: WebdriverIO.Element): Promise<string> {
  return (await element.getAttribute(driver.isIOS ? 'name' : 'resource-id')) ?? '';
}
