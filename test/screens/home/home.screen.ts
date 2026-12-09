import { AddMenu } from '#components/add-menu';
import { ActionSheet, Sheet } from '#components/sheets';
import { timeouts } from '#config/timeouts';
import { Component, type ComponentOptions } from '#core/component';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.home;
const inWidgets: ComponentOptions = { scrollable: ids.widgets };

class TodayCard extends Component {
  constructor() {
    super(ids.today.root, inWidgets);
  }

  get header(): ChainablePromiseElement {
    return this.element(ids.today.header);
  }

  get empty(): ChainablePromiseElement {
    return this.element(ids.today.empty);
  }

  get chips(): ChainablePromiseElement {
    return this.element(ids.today.chips);
  }

  get inProgress(): ChainablePromiseElement {
    return this.element(ids.today.inProgress);
  }

  get rest(): ChainablePromiseElement {
    return this.element(ids.today.rest);
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.today.loadError);
  }

  async waitForLoaded(): Promise<this> {
    await this.element(ids.today.loading).waitForDisplayed({ reverse: true });
    return this.waitForDisplayed();
  }

  async start(): Promise<void> {
    await this.tap(ids.today.start);
  }

  async viewNext(): Promise<void> {
    await this.tap(ids.today.viewNext);
  }

  async generateProgram(): Promise<void> {
    await this.tap(ids.today.generate);
  }

  async createProgram(): Promise<void> {
    await this.tap(ids.today.create);
  }

  async openHeader(): Promise<void> {
    await this.tap(ids.today.header);
  }
}

const calendar = ids.calendarWidget;

class CalendarWidget extends Component {
  readonly dayPicker = new ActionSheet(calendar.dayPicker);

  constructor() {
    super(calendar.root, inWidgets);
  }

  get doneCount(): ChainablePromiseElement {
    return this.element(calendar.doneCount);
  }

  get loadError(): ChainablePromiseElement {
    return this.element(calendar.loadError);
  }

  day(dateIso: string): ChainablePromiseElement {
    return this.element(calendar.day(dateIso).root);
  }

  mark(dateIso: string, mark: string): ChainablePromiseElement {
    return this.element(calendar.day(dateIso).mark(mark));
  }

  async openCalendar(): Promise<void> {
    await this.tap(calendar.header);
  }

  async openDay(dateIso: string): Promise<void> {
    await this.tap(calendar.day(dateIso).root);
  }

  async pickDay(dayId: string): Promise<void> {
    await this.dayPicker.waitForDisplayed();
    await this.tap(calendar.dayPicker.day(dayId));
  }
}

const journal = ids.journalWidget;

class JournalWidget extends Component {
  constructor() {
    super(journal.root, inWidgets);
  }

  get name(): ChainablePromiseElement {
    return this.element(journal.name);
  }

  get noJournal(): ChainablePromiseElement {
    return this.element(journal.noJournal);
  }

  get loadError(): ChainablePromiseElement {
    return this.element(journal.loadError);
  }

  async waitForLoaded(): Promise<this> {
    await this.element(journal.loading).waitForDisplayed({ reverse: true });
    return this.waitForDisplayed();
  }

  async open(): Promise<void> {
    await this.tap(journal.root);
  }

  async addJournal(): Promise<void> {
    await this.tap(journal.addJournal);
  }
}

const metrics = ids.metrics;

class MetricTiles extends Component {
  constructor() {
    super(metrics.root, inWidgets);
  }

  get volumeValue(): ChainablePromiseElement {
    return this.element(metrics.volumeValue);
  }

  get volumeChange(): ChainablePromiseElement {
    return this.element(metrics.volumeChange);
  }

  get keyLiftName(): ChainablePromiseElement {
    return this.element(metrics.keyLiftName);
  }

  get keyLiftValue(): ChainablePromiseElement {
    return this.element(metrics.keyLiftValue);
  }

  get keyLiftChange(): ChainablePromiseElement {
    return this.element(metrics.keyLiftChange);
  }

  async openVolume(): Promise<void> {
    await this.tap(metrics.volumeTile);
  }

  async openKeyLift(): Promise<void> {
    await this.tap(metrics.keyLiftTile);
  }
}

class HomeScreen extends Screen {
  readonly add = new AddMenu(ids.add);
  readonly today = new TodayCard();
  readonly calendar = new CalendarWidget();
  readonly journal = new JournalWidget();
  readonly metrics = new MetricTiles();
  readonly noWorkoutSheet = new Sheet(ids.noWorkoutSheet);

  constructor() {
    super(ids.widgets, { loading: ids.loading, loadingTimeout: timeouts.screenLoad });
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }
}

export const homeScreen = new HomeScreen();
