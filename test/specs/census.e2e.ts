import { resetApp } from '#flows/app.flow';
import { signInBySession } from '#flows/auth.flow';
import {
  accountMenu,
  coachScreen,
  header,
  homeScreen,
  journalFormScreen,
  journalPickProgramScreen,
  journalsTab,
  pickProgramOrBlankSheet,
  profileScreen,
  programFormScreen,
  programGenerateScreen,
  programsScreen,
  progressScreen,
  settingsScreen,
  tabBar,
} from '#screens';

/**
 * Screen census: reaches every screen that needs no data in the account, and waits for it to load.
 * It checks the root and loading test IDs of the screen objects, and fails first when the app
 * renames one. Screens that need a program
 * (calendar, program and day detail), a journal or an exercise are not here: nothing guarantees the
 * account has one. Screens that exist only for an item (a program, a journal, an exercise) are not
 * here: nothing guarantees the account has one.
 */
describe('Census', () => {
  before(async () => {
    await resetApp();
    await signInBySession();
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
