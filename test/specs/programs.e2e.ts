import { expect } from '@wdio/globals';
import { qase } from 'wdio-qase-reporter';
import { expectDisplayed, expectEventually, expectToShow } from '#core/matchers';
import { Account, type StoredProgram } from '#data/account';
import { program, type NewProgram } from '#data/factories';
import { resetApp } from '#flows/app.flow';
import { signInBySession } from '#flows/auth.flow';
import {
  header,
  homeScreen,
  programDayScreen,
  programDetailScreen,
  programFormScreen,
  programsScreen,
  tabBar,
} from '#screens';

const active = (item: NewProgram): StoredProgram => ({ ...item, status: 'active' });

/** An item of a list that the test itself has filled. */
function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new Error(`No item ${index} in a list of ${items.length}.`);
  return item;
}

describe('Programs', () => {
  let account: Account;

  /** Signs in to the emptied account, with `stored` as its only programs, and opens the tab. */
  async function openPrograms(...stored: NewProgram[]) {
    const created = [];
    for (const item of stored) created.push(await account.createProgram(item));
    await signInBySession(account);
    await tabBar.open('programs');
    await programsScreen.waitForLoaded();
    return created;
  }

  async function openNewProgram(): Promise<void> {
    await openPrograms();
    await programsScreen.add.choose('create');
    await programFormScreen.waitForLoaded();
  }

  beforeEach(async () => {
    await resetApp();
    account = await Account.signIn();
    await account.reset();
  });

  it(qase(15, 'Programs empty state'), async () => {
    await openPrograms();

    await expect(programsScreen.empty).toBeDisplayed();
    await expect(programsScreen.createButton).toBeDisplayed();
  });

  it(qase(16, 'Create a program manually'), async () => {
    const wanted = program({
      days: [
        {
          name: 'Push',
          scheduledDate: null,
          exercises: [
            {
              name: 'Barbell Bench Press',
              restSeconds: 90,
              // A new exercise comes with three sets of 10 without a weight.
              sets: [
                { reps: 6, weight: 62.5 },
                { reps: 10, weight: null },
                { reps: 10, weight: null },
              ],
            },
          ],
        },
        { name: 'Rest', scheduledDate: null, exercises: [] },
      ],
    });
    await openNewProgram();

    await programFormScreen.name.fill(wanted.name);
    const push = programFormScreen.day(0);
    await push.name.fill('Push');
    await push.addExercise('Barbell Bench Press');
    await push.exercise(0).fillSet(0, { reps: 6, weight: 62.5 });
    await programFormScreen.setRest(0, 0, 90);
    await programFormScreen.addDay();
    await programFormScreen.day(1).name.fill('Rest');
    await programFormScreen.save();
    await programFormScreen.waitForHidden();

    await expectEventually(() => account.programs(), [active(wanted)]);
    await expectDisplayed(await programsScreen.cardByName(wanted.name));
  });

  it(qase(17, 'Program name is required'), async () => {
    await openNewProgram();
    await programFormScreen.day(0).name.fill('Push');

    await programFormScreen.save();

    await expect(programFormScreen.name.error).toBeDisplayed();
    await expectDisplayed(programFormScreen);
    expect(await account.programs()).toEqual([]);
  });

  it(qase(18, 'Add and remove program days'), async () => {
    await openNewProgram();
    await programFormScreen.day(0).name.fill('Push');
    await programFormScreen.addDay();
    await programFormScreen.day(1).name.fill('Pull');

    await programFormScreen.day(0).remove();

    // The day that stays moves up to the first place.
    await expectDisplayed(programFormScreen.day(1), false);
    await expect(await programFormScreen.day(0).revealed()).toHaveText('Pull');
  });

  it(qase(21, 'View program details'), async () => {
    const stored = program();
    const created = at(await openPrograms(stored), 0);

    await programsScreen.card(created.id).open();
    await programDetailScreen.waitForLoaded();
    await expectToShow(programDetailScreen, stored.name);
    for (const day of created.days) {
      await expectToShow(programDetailScreen.day(day.id), day.name);
    }

    // The first exercise of a day that is not done shows its sets.
    await programDetailScreen.openDay(at(created.days, 1).id);
    await programDayScreen.waitForLoaded();
    const squat = await programDayScreen.exerciseByName('Back Squat');
    await expect(squat.set(0)).toHaveText('5 × 80kg');
  });

  it(qase(22, 'Edit a program'), async () => {
    const stored = program();
    const created = at(await openPrograms(stored), 0);
    const [dayA, dayB] = [at(stored.days, 0), at(stored.days, 1)];
    const bench = at(dayA.exercises, 0);
    const wanted: NewProgram = {
      name: `${stored.name} edited`,
      days: [
        {
          ...dayA,
          exercises: [{ ...bench, sets: [{ reps: 12, weight: 45 }, at(bench.sets, 1)] }],
        },
        dayB,
      ],
    };

    await programsScreen.card(created.id).choose('edit');
    await programFormScreen.waitForLoaded();
    await programFormScreen.name.fill(wanted.name);
    await programFormScreen.day(0).exercise(0).fillSet(0, { reps: 12, weight: 45 });
    await programFormScreen.save();
    await programFormScreen.waitForHidden();

    await expectEventually(() => account.programs(), [active(wanted)]);
    // The screens show the change too, not only the backend.
    await expectToShow(programsScreen.card(created.id), wanted.name);
    await programsScreen.card(created.id).open();
    await programDetailScreen.waitForLoaded();
    await expectToShow(programDetailScreen, wanted.name);
  });

  it(qase(23, 'Unsaved changes prompt when leaving program edit'), async () => {
    const stored = program();
    const created = at(await openPrograms(stored), 0);
    await programsScreen.card(created.id).choose('edit');
    await programFormScreen.waitForLoaded();
    await programFormScreen.name.fill('Not saved');

    await header.back();
    await expectDisplayed(programFormScreen.discardSheet);
    await programFormScreen.discardSheet.keepGoing();
    await expect(await programFormScreen.name.revealed()).toHaveText('Not saved');

    await header.back();
    await expectDisplayed(programFormScreen.discardSheet);
    await programFormScreen.discardSheet.confirm();

    await expectToShow(programsScreen.card(created.id), stored.name);
    expect(await account.programs()).toEqual([active(stored)]);
  });

  it(qase(24, 'Archive and unarchive a program'), async () => {
    const stored = program();
    const created = at(await openPrograms(stored), 0);
    const card = programsScreen.card(created.id);

    await card.choose('toggleStatus');
    await expect(programsScreen.archivedHeading).toBeDisplayed();
    await expectEventually(() => account.programs(), [{ ...stored, status: 'archived' }]);

    await card.choose('toggleStatus');
    await expect(programsScreen.archivedHeading).not.toBeDisplayed();
    await expectEventually(() => account.programs(), [active(stored)]);
  });

  it(qase(25, 'Delete a program'), async () => {
    const created = at(await openPrograms(program()), 0);

    await programsScreen.card(created.id).delete();

    await expect(programsScreen.empty).toBeDisplayed();
    expect(await account.programs()).toEqual([]);
    await tabBar.open('home');
    await homeScreen.today.waitForLoaded();
    await expect(homeScreen.today.empty).toBeDisplayed();
  });
});
