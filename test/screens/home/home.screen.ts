import { AddMenu } from '#components/add-menu';
import { Sheet } from '#components/sheets';
import { timeouts } from '#config/timeouts';
import { Component, type ComponentOptions } from '#core/component';
import { LoadingComponent } from '#core/loading-component';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.home;
const inWidgets: ComponentOptions = { scrollable: ids.widgets };

class TodayCard extends LoadingComponent {
  constructor() {
    // Without a program the empty state replaces the card.
    super([ids.today.root, ids.today.empty], { loading: ids.today.loading, ...inWidgets });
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

  async start(): Promise<void> {
    await this.tap(ids.today.start);
  }

  async viewNext(): Promise<void> {
    await this.tap(ids.today.viewNext);
  }

  async createProgram(): Promise<void> {
    await this.tap(ids.today.create);
  }
}

const calendar = ids.calendarWidget;

class CalendarWidget extends Component {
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
}

const journal = ids.journalWidget;

class JournalWidget extends LoadingComponent {
  constructor() {
    super(journal.root, { loading: journal.loading, ...inWidgets });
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
