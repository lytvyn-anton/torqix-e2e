import { qase } from 'wdio-qase-reporter';

// Qase suite "AI program generation". Pending until the app exposes testIDs; remove
// `.skip` and add steps via page objects as each screen becomes available.
describe("AI program generation", () => {
  it.skip(qase(29, "Incomplete profile blocks generation"));
});
