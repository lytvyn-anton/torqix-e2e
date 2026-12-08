import { qase } from 'wdio-qase-reporter';

// Qase suite "Home & schedule". Pending until the app exposes testIDs; remove
// `.skip` and add steps via page objects as each screen becomes available.
describe("Home & schedule", () => {
  it.skip(qase(51, "Home empty state without programs"));

  it.skip(qase(52, "Home shows the next workout"));

  it.skip(qase(53, "Journal card on Home"));
});
