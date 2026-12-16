import { platform } from '#core/platform/index';

export const ENTITY_ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

export type Scrollable = string | true;

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function byTestId(id: string): string {
  return platform().byTestId(id);
}

export function byTestIdPattern(pattern: string): string {
  return platform().byTestIdPattern(pattern);
}

export function byAnyTestId(ids: readonly string[]): string {
  return byTestIdPattern(`^(${ids.map(escapeRegex).join('|')})$`);
}

export function byEntityPrefix(prefix: string): string {
  return byTestIdPattern(`^${escapeRegex(prefix)}${ENTITY_ID}$`);
}

export function byText(text: string): string {
  return platform().byText(text);
}

/** The scroll container: by testID, or (`true`) the first scrollable view on screen. */
export function byScrollable(scrollable: Scrollable): string {
  return scrollable === true ? platform().firstScrollable : byTestId(scrollable);
}

export async function testIdOf(element: WebdriverIO.Element): Promise<string> {
  return (await element.getAttribute(platform().testIdAttribute)) ?? '';
}

export const checkedState = platform().checkedState;

export async function isChecked(element: WebdriverIO.Element): Promise<boolean> {
  const value = (await element.getAttribute(checkedState.attribute)) ?? '';
  const { on } = checkedState;
  return typeof on === 'string' ? value === on : on.test(value);
}
