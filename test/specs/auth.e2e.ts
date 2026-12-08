import { qase } from 'wdio-qase-reporter';

// Qase suite "Auth". Pending until the app exposes testIDs; remove
// `.skip` and add steps via page objects as each screen becomes available.
describe("Auth", () => {
  it.skip(qase(1, "Sign up with a valid email and password"));

  it.skip(qase(2, "Sign up with an already registered email"));

  it.skip(qase(3, "Sign up validation: empty, invalid email, short and too long password"));

  it.skip(qase(4, "Sign in with valid credentials"));

  it.skip(qase(5, "Sign in with wrong password"));

  it.skip(qase(6, "Sign in validation for empty fields"));

  it.skip(qase(10, "Sign out"));

  it.skip(qase(11, "Sign out can be cancelled"));
});
