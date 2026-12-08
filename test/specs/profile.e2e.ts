import { qase } from 'wdio-qase-reporter';

// Qase suite "Profile". Pending until the app exposes testIDs; remove
// `.skip` and add steps via page objects as each screen becomes available.
describe("Profile", () => {
  it.skip(qase(12, "Fill and save profile"));

  it.skip(qase(13, "Profile data persists across sign-out and sign-in"));
});
