import { ActionSheet, ConfirmSheet, type SheetItem } from '../../components/sheets';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.programs.detail;

export type ProgramDetailAction = SheetItem<typeof ids.menu>;

class ProgramDetailScreen extends Screen {
  readonly menu = new ActionSheet(ids.menu);
  readonly deleteSheet = new ConfirmSheet(ids.deleteSheet);

  constructor() {
    super(ids.screen, { loading: ids.loading, scrollable: true });
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }

  get currentBadge(): ChainablePromiseElement {
    return this.element(ids.current);
  }

  get range(): ChainablePromiseElement {
    return this.element(ids.range);
  }

  get progress(): ChainablePromiseElement {
    return this.element(ids.progress);
  }

  week(week: number): ChainablePromiseElement {
    return this.element(ids.week(week));
  }

  day(dayId: string): ChainablePromiseElement {
    return this.element(ids.day(dayId).root);
  }

  dayDone(dayId: string): ChainablePromiseElement {
    return this.element(ids.day(dayId).done);
  }

  async openDay(dayId: string): Promise<void> {
    await this.tap(ids.day(dayId).root);
  }

  async makeCurrent(): Promise<void> {
    await this.tap(ids.makeCurrent);
  }

  async startToday(): Promise<void> {
    await this.tap(ids.startToday);
  }

  async choose(action: ProgramDetailAction): Promise<void> {
    await this.tap(ids.menuButton);
    await this.menu.select(action);
  }

  async delete(): Promise<void> {
    await this.choose('delete');
    await this.deleteSheet.waitForDisplayed();
    await this.deleteSheet.confirm();
  }
}

export const programDetailScreen = new ProgramDetailScreen();
