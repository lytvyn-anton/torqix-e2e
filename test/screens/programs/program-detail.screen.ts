import { Component } from '#core/component';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.programs.detail;

class ProgramDetailDay extends Component {
  constructor(dayId: string) {
    super(ids.day(dayId).root, { scrollable: true });
  }
}

class ProgramDetailScreen extends Screen {
  constructor() {
    super(ids.screen, { loading: ids.loading, scrollable: true });
  }

  day(dayId: string): ProgramDetailDay {
    return new ProgramDetailDay(dayId);
  }

  async openDay(dayId: string): Promise<void> {
    await this.tap(ids.day(dayId).root);
  }
}

export const programDetailScreen = new ProgramDetailScreen();
