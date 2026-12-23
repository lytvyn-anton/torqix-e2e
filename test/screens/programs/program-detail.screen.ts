import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.programs.detail;

class ProgramDetailScreen extends Screen {
  constructor() {
    super(ids.screen, { loading: ids.loading, scrollable: true });
  }

  async openDay(dayId: string): Promise<void> {
    await this.tap(ids.day(dayId).root);
  }
}

export const programDetailScreen = new ProgramDetailScreen();
