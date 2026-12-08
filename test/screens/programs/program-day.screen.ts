import { ConfirmSheet, Sheet } from '../../components/sheets';
import { Component, type ComponentOptions } from '../../core/component';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.programs.day;
const inDay: ComponentOptions = { scrollable: true };

export class WorkoutExercise extends Component {
  private readonly ids: ReturnType<typeof ids.exercise>;

  constructor(readonly exerciseId: string) {
    super(ids.exercise(exerciseId).root, inDay);
    this.ids = ids.exercise(exerciseId);
  }

  get verdict(): ChainablePromiseElement {
    return this.element(this.ids.verdict);
  }

  set(setIndex: number): ChainablePromiseElement {
    return this.element(this.ids.set(setIndex));
  }

  setMark(setIndex: number): ChainablePromiseElement {
    return this.element(this.ids.setMark(setIndex));
  }

  setDiff(setIndex: number): ChainablePromiseElement {
    return this.element(this.ids.setDiff(setIndex));
  }

  async toggleSets(): Promise<void> {
    await this.tap(this.ids.expand);
  }

  async startFromSet(setIndex: number): Promise<void> {
    await this.tap(this.ids.startSet(setIndex));
  }
}

const actual = ids.setActual;

class SetActualSheet extends Sheet<typeof actual> {
  constructor() {
    super(actual);
  }

  get diff(): ChainablePromiseElement {
    return this.element(actual.diff);
  }

  get reps(): ChainablePromiseElement {
    return this.element(actual.reps.value);
  }

  get weight(): ChainablePromiseElement {
    return this.element(actual.weight.value);
  }

  async adjustReps(delta: number): Promise<void> {
    await this.step(delta, actual.reps.less, actual.reps.more);
  }

  async adjustWeight(delta: number): Promise<void> {
    await this.step(delta, actual.weight.less, actual.weight.more);
  }

  private async step(delta: number, lessId: string, moreId: string): Promise<void> {
    for (let i = 0; i < Math.abs(delta); i++) {
      await this.tap(delta < 0 ? lessId : moreId);
    }
  }
}

class RestTimer extends Component {
  constructor() {
    super(ids.rest.root);
  }

  get countdown(): ChainablePromiseElement {
    return this.element(ids.rest.countdown);
  }

  get next(): ChainablePromiseElement {
    return this.element(ids.rest.next);
  }

  async shorten(): Promise<void> {
    await this.tap(ids.rest.minus);
  }

  async extend(): Promise<void> {
    await this.tap(ids.rest.plus);
  }

  async skip(): Promise<void> {
    await this.tap(ids.rest.skip);
    await this.waitForHidden();
  }
}

class ProgramDayScreen extends Screen {
  readonly setActual = new SetActualSheet();
  readonly rest = new RestTimer();
  readonly onTimeAlerts = new Sheet(ids.onTimeAlerts);
  readonly replaceWorkoutSheet = new ConfirmSheet(ids.replaceWorkout);
  readonly discardWorkoutSheet = new ConfirmSheet(ids.discardWorkout);

  constructor() {
    super(ids.screen, { loading: ids.loading, ...inDay });
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }

  get notFound(): ChainablePromiseElement {
    return this.element(ids.notFound);
  }

  get empty(): ChainablePromiseElement {
    return this.element(ids.empty);
  }

  get elapsed(): ChainablePromiseElement {
    return this.element(ids.elapsed);
  }

  get dockTarget(): ChainablePromiseElement {
    return this.element(ids.dock.target);
  }

  get dockReps(): ChainablePromiseElement {
    return this.element(ids.dock.reps);
  }

  get dockWeight(): ChainablePromiseElement {
    return this.element(ids.dock.weight);
  }

  exercise(exerciseId: string): WorkoutExercise {
    return new WorkoutExercise(exerciseId);
  }

  async completeSet(): Promise<void> {
    await this.tap(ids.setDone);
  }

  async undo(): Promise<void> {
    await this.tap(ids.undo);
  }

  async edit(): Promise<void> {
    await this.tap(ids.edit);
  }

  async finish(): Promise<void> {
    await this.tap(ids.finish);
  }

  async done(): Promise<void> {
    await this.tap(ids.done);
  }

  async discard(): Promise<void> {
    await this.tap(ids.discard);
    await this.discardWorkoutSheet.waitForDisplayed();
    await this.discardWorkoutSheet.confirm();
  }
}

export const programDayScreen = new ProgramDayScreen();
