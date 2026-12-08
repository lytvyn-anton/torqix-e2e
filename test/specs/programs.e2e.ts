import { qase } from 'wdio-qase-reporter';

// Qase suite "Programs". Pending until the app exposes testIDs; remove
// `.skip` and add steps via page objects as each screen becomes available.
describe("Programs", () => {
  it.skip(qase(15, "Programs empty state"));

  it.skip(qase(16, "Create a program manually"));

  it.skip(qase(17, "Program name is required"));

  it.skip(qase(18, "Add and remove program days"));

  it.skip(qase(21, "View program details"));

  it.skip(qase(22, "Edit a program"));

  it.skip(qase(23, "Unsaved changes prompt when leaving program edit"));

  it.skip(qase(24, "Archive and unarchive a program"));

  it.skip(qase(25, "Delete a program"));
});
