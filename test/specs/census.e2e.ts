import { Account, type Created } from '#data/account';
import { journal, program } from '#data/factories';
import { resetApp } from '#flows/app.flow';
import { signInBySession } from '#flows/auth.flow';
import {
  accountMenu,
  coachScreen,
  exerciseProgressScreen,
  header,
  homeScreen,
  journalDayScreen,
  journalFormScreen,
  journalPickProgramScreen,
  journalScreen,
  journalsTab,
  pickProgramOrBlankSheet,
  profileScreen,
  programCalendarScreen,
  programDayScreen,
  programDetailScreen,
  programFormScreen,
  programGenerateScreen,
  programsScreen,
  progressScreen,
  settingsScreen,
  tabBar,
} from '#screens';

function firstDay({ days: [day] }: Created): string {
  if (!day) throw new Error('The item was created without days.');
  return day.id;
}

/**
 * Screen census: reaches every screen and waits for it to load. It checks the root and loading test
 * IDs of the screen objects, and fails first when the app renames one.
 */
describe('Census: empty account', () => {
  before(async () => {
    await resetApp();
    const account = await Account.signIn();
    await account.reset();
    await signInBySession(account);
  });

  it('opens every tab', async () => {
    await tabBar.open('programs');
    await programsScreen.waitForLoaded();
    await programsScreen.showJournals();
    await programsScreen.showPrograms();

    await tabBar.open('progress');
    await progressScreen.waitForLoaded();

    await tabBar.open('coach');
    await coachScreen.waitForLoaded();

    await tabBar.open('home');
    await homeScreen.waitForLoaded();
  });

  it('opens the account menu screens', async () => {
    await accountMenu.openProfile();
    await profileScreen.waitForLoaded();
    await header.back();
    await homeScreen.waitForLoaded();

    await accountMenu.openSettings();
    await settingsScreen.waitForLoaded();
    await header.back();
    await homeScreen.waitForLoaded();
  });

  it('opens the screens of the add menu', async () => {
    await homeScreen.add.choose('create');
    await programFormScreen.waitForLoaded();
    await header.back();
    await homeScreen.waitForLoaded();

    await homeScreen.add.choose('generate');
    await programGenerateScreen.waitForLoaded();
    await header.back();
    await homeScreen.waitForLoaded();

    await homeScreen.add.choose('journalBlank');
    await journalFormScreen.waitForLoaded();
    await header.back();
    await homeScreen.waitForLoaded();

    await homeScreen.add.choose('journalFromProgram');
    await journalPickProgramScreen.waitForLoaded();
    await header.back();
    await homeScreen.waitForLoaded();

    await homeScreen.add.choose('askCoach');
    await coachScreen.waitForLoaded();
    await tabBar.open('home');
    await homeScreen.waitForLoaded();
  });

  it('opens the journals list', async () => {
    await tabBar.open('programs');
    await (await programsScreen.waitForLoaded()).showJournals();
    await journalsTab.waitForLoaded();
  });

  it('opens the journal sheet of the home screen', async () => {
    await tabBar.open('home');
    await homeScreen.journal.addJournal();
    await pickProgramOrBlankSheet.waitForDisplayed();
    await pickProgramOrBlankSheet.select('blank');
    await journalFormScreen.waitForLoaded();
  });
});

describe('Census: account with a program and a journal', () => {
  let storedProgram: Created;
  let storedJournal: Created;

  before(async () => {
    await resetApp();
    const account = await Account.signIn();
    await account.reset();
    storedProgram = await account.createProgram(program());
    storedJournal = await account.createJournal(journal());
    await signInBySession(account);
  });

  it('opens the program calendar', async () => {
    await homeScreen.calendar.openCalendar();
    await programCalendarScreen.waitForLoaded();
    await header.back();
    await homeScreen.waitForLoaded();
  });

  it('opens a program and its day', async () => {
    await tabBar.open('programs');
    await (await programsScreen.waitForLoaded()).card(storedProgram.id).open();
    await programDetailScreen.waitForLoaded();
    await programDetailScreen.openDay(firstDay(storedProgram));
    await programDayScreen.waitForLoaded();
    await header.back();
    await programDetailScreen.waitForLoaded();
    await header.back();
  });

  it('opens a journal, its day and the progress of an exercise', async () => {
    await tabBar.open('programs');
    await (await programsScreen.waitForLoaded()).showJournals();
    await journalsTab.row(storedJournal.id).open();
    await journalScreen.waitForLoaded();
    await journalScreen.openDay(firstDay(storedJournal));
    await journalDayScreen.waitForLoaded();
    await journalDayScreen.openExerciseProgress(0);
    await exerciseProgressScreen.waitForLoaded();
  });
});
