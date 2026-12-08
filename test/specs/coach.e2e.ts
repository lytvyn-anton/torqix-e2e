import { qase } from 'wdio-qase-reporter';

// Qase suite "Coach". Pending until the app exposes testIDs; remove
// `.skip` and add steps via page objects as each screen becomes available.
describe("Coach", () => {
  it.skip(qase(47, "Coach empty state"));
});
