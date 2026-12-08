import { qase } from 'wdio-qase-reporter';

// Qase suite "Journal". Pending until the app exposes testIDs; remove
// `.skip` and add steps via page objects as each screen becomes available.
describe("Journal", () => {
  it.skip(qase(32, "Journals empty state"));

  it.skip(qase(33, "Create a journal from a program"));

  it.skip(qase(34, "Log sets and save a workout"));

  it.skip(qase(35, "Delete a set row"));

  it.skip(qase(37, "Unsaved workout: Save / Discard / Keep editing"));

  it.skip(qase(40, "Archive, unarchive and delete a journal"));
});
