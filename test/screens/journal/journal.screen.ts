import { ActionSheet, ConfirmSheet, type SheetItem } from '../../components/sheets';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.journal.detail;

export type JournalAction = SheetItem<typeof ids.menu>;

class JournalScreen extends Screen {
  readonly menu = new ActionSheet(ids.menu);
  readonly deleteSheet = new ConfirmSheet(ids.deleteSheet);

  constructor() {
    super(ids.screen, { loading: ids.loading, scrollable: true });
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }

  get fromProgram(): ChainablePromiseElement {
    return this.element(ids.fromProgram);
  }

  get daysEmpty(): ChainablePromiseElement {
    return this.element(ids.daysEmpty);
  }

  day(dayId: string): ChainablePromiseElement {
    return this.element(ids.day(dayId));
  }

  async openDay(dayId: string): Promise<void> {
    await this.tap(ids.day(dayId));
  }

  async openDayByName(name: string): Promise<void> {
    await this.openDay(await this.entityIdByText(ids.day(''), name));
  }

  async choose(action: JournalAction): Promise<void> {
    await this.tap(ids.menuButton);
    await this.menu.select(action);
  }

  async delete(): Promise<void> {
    await this.choose('delete');
    await this.deleteSheet.waitForDisplayed();
    await this.deleteSheet.confirm();
  }
}

export const journalScreen = new JournalScreen();
