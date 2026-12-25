/** Makes text fit to be public: the CI log and the job summary of this repository can be read by anyone. */

const secretNamePattern = /TOKEN|PASSWORD|SECRET|EMAIL|KEY|RECIPIENT|CREDENTIAL|SUPABASE/i;

// eslint-disable-next-line no-control-regex
const ansiPattern = /\u001b\[[\d;]*m/g;
/** Shapes of secrets that are not in the environment, such as the session of a test. */
const secretPatterns: [RegExp, string][] = [
  [/\beyJ[\w-]{5,}\.[\w-]+(\.[\w-]*)?/g, '[jwt]'],
  // The e2e session link, and token parameters of any other URL.
  [/((?:^|[?&#\s])(?:\w+_)?token=)[^&"'`\s]+/gi, '$1[secret]'],
  [/[\w.+%-]+(?:@|%40)[\w-]+(?:\.[\w-]+)+/gi, '[email]'],
  [/(?:\w+:\/\/)?[\w-]+\.supabase\.(?:co|in)\b/gi, '[supabase]'],
];

// Locators may stay readable: they come from the test code, never from typed input.
const locatorPattern = /^(~|#|\/\/|id=|android=|-android|-ios|xpath)/;
// UiSelector locators nest quotes (`android=new UiSelector().resourceId("x")`): kept whole.
const uiSelectorPattern = /android=new UiSelector\(\)(\.\w+\((["'])[^"']*\2\))*/g;
// A quote opens a value only at a word boundary, so apostrophes in "can't" are left alone. The title
// in the launcher's `[0-1] Error in "Suite.test"` stays: it comes from the test code too.
const quotedPattern = /(?<!\w)(?<!^\[\d+-\d+\] Error in )(["'`])([^"'`]*)\1(?!\w)/g;

/** The values of the variables that hold secrets, as they are and URL-encoded, longest first. */
function secretValues(env: NodeJS.ProcessEnv): string[] {
  const values = Object.entries(env)
    .flatMap(([name, value]) => (secretNamePattern.test(name) && value ? [value.trim()] : []))
    .filter((value) => value.length >= 4)
    .flatMap((value) => [value, encodeURIComponent(value)]);
  return [...new Set(values)].sort((a, b) => b.length - a.length);
}

/**
 * Returns a function that removes colour codes, the secrets of `env`, tokens, e-mail addresses, the
 * backend's address and quoted values (typed text) from a text.
 */
export function createCleaner(env: NodeJS.ProcessEnv = process.env): (text: string) => string {
  const secrets = secretValues(env);
  return (text) => {
    // Colour codes first: in a coloured diff they can split a secret.
    let clean = text.replace(ansiPattern, '');
    for (const secret of secrets) clean = clean.replaceAll(secret, '[secret]');
    for (const [pattern, replacement] of secretPatterns) {
      clean = clean.replace(pattern, replacement);
    }
    return maskQuoted(clean);
  };
}

function maskQuoted(text: string): string {
  const kept: string[] = [];
  // UiSelector locators are parked as \u0000<n>\u0000 while quoted values are masked.
  /* eslint-disable no-control-regex */
  return text
    .replace(uiSelectorPattern, (locator) => `\u0000${kept.push(locator) - 1}\u0000`)
    .replace(quotedPattern, (match, quote: string, value: string) =>
      locatorPattern.test(value) || /^\u0000\d+\u0000$/.test(value) ? match : `${quote}…${quote}`,
    )
    .replace(/\u0000(\d+)\u0000/g, (_, index: string) => kept[Number(index)] ?? '');
  /* eslint-enable no-control-regex */
}
