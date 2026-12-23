import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.programs.day;

class ProgramDayScreen extends Screen {
  constructor() {
    super(ids.screen, { loading: ids.loading, scrollable: true });
  }
}

export const programDayScreen = new ProgramDayScreen();
