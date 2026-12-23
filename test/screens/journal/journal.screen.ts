import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.journal.detail;

class JournalScreen extends Screen {
  constructor() {
    super(ids.screen, { loading: ids.loading, scrollable: true });
  }

  async openDay(dayId: string): Promise<void> {
    await this.tap(ids.day(dayId));
  }
}

export const journalScreen = new JournalScreen();
