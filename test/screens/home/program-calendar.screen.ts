import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.home.programCalendar;

class ProgramCalendarScreen extends Screen {
  constructor() {
    super(ids.screen, { loading: ids.loading });
  }
}

export const programCalendarScreen = new ProgramCalendarScreen();
