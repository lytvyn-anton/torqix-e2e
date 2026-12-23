import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.journal.day;

class JournalDayScreen extends Screen {
  constructor() {
    super(ids.screen, { loading: ids.loading, scrollable: ids.scroll });
  }

  async openExerciseProgress(exerciseIndex: number): Promise<void> {
    await this.tap(ids.exercise(exerciseIndex).progress);
  }
}

export const journalDayScreen = new JournalDayScreen();
