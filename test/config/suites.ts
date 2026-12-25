/**
 * The only list of suite names. Run one with `npm test -- --suite <name>`; without --suite every spec
 * runs. `npm run check` compares it with the `suite` options in .github/workflows/e2e.yml.
 */
export const suites: Record<string, string[]> = {
  smoke: ['./test/specs/smoke.e2e.ts'],
  // Qase 4 (sign in) lives in the smoke spec, so that a full run does not repeat it.
  auth: ['./test/specs/smoke.e2e.ts', './test/specs/auth.e2e.ts'],
  profile: ['./test/specs/profile.e2e.ts'],
  programs: ['./test/specs/programs.e2e.ts'],
  census: ['./test/specs/census.e2e.ts'],
};
