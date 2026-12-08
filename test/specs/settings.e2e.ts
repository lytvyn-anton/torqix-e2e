import { qase } from 'wdio-qase-reporter';

// Qase suite "Settings". Pending until the app exposes testIDs; remove
// `.skip` and add steps via page objects as each screen becomes available.
describe("Settings", () => {
  it.skip(qase(55, "Switch theme"));

  it.skip(qase(56, "Switch language (en / uk / pl)"));

  it.skip(qase(57, "Account email is shown"));
});
