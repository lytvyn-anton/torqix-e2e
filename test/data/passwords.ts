/** Password length limits enforced by the sign-up form (observed on the app; boundary tests derive from these). */
export const passwordRules = { minLength: 6, maxLength: 72 } as const;

/** A password of exactly `length` characters, so boundary values are explicit in the tests. */
export function passwordOfLength(length: number): string {
  return 'Aa1'.padEnd(length, 'x');
}
