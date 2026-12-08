import { qase } from 'wdio-qase-reporter';

// Qase suite "Progress". Pending until the app exposes testIDs; remove
// `.skip` and add steps via page objects as each screen becomes available.
describe("Progress", () => {
  it.skip(qase(42, "Progress empty state"));

  it.skip(qase(43, "Logged sets show in exercise progress"));

  it.skip(qase(44, "Chart toggle: Top set and Volume"));

  it.skip(qase(45, "Chart with too little data"));
});
