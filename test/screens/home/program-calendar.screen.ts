import { ActionSheet } from '../../components/sheets';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.home.programCalendar;

class ProgramCalendarScreen extends Screen {
  readonly dayPicker = new ActionSheet(ids.dayPicker);

  constructor() {
    super(ids.screen, { loading: ids.loading });
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }

  day(dateIso: string): ChainablePromiseElement {
    return this.element(ids.day(dateIso));
  }

  async previousMonth(): Promise<void> {
    await this.tap(ids.prevMonth);
  }

  async nextMonth(): Promise<void> {
    await this.tap(ids.nextMonth);
  }

  async openDay(dateIso: string): Promise<void> {
    await this.tap(ids.day(dateIso));
  }

  async pickDay(dayId: string): Promise<void> {
    await this.dayPicker.waitForDisplayed();
    await this.tap(ids.dayPicker.day(dayId));
  }
}

export const programCalendarScreen = new ProgramCalendarScreen();
