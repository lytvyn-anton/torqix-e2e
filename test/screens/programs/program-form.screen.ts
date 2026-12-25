import { ExerciseEditor } from '#components/exercise-editor';
import { exercisePicker } from '#components/exercise-picker';
import { ActionSheet, ConfirmSheet, Sheet } from '#components/sheets';
import { TextField } from '#components/text-field';
import { Component, type ComponentOptions } from '#core/component';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.programs.form;
const inForm: ComponentOptions = { scrollable: ids.scroll };

export class ProgramFormDay extends Component {
  readonly name: TextField;
  private readonly ids: ReturnType<typeof ids.day>;

  constructor(readonly dayIndex: number) {
    super(ids.day(dayIndex).root, inForm);
    this.ids = ids.day(dayIndex);
    // The root of a day is its name field.
    this.name = new TextField({ root: this.ids.root, error: ids.dayNameError }, inForm);
  }

  exercise(exerciseIndex: number): ExerciseEditor {
    return new ExerciseEditor(this.ids.exercise(exerciseIndex), inForm);
  }

  async addExercise(name: string): Promise<void> {
    await this.tap(this.ids.addExercise);
    await exercisePicker.waitForDisplayed();
    await exercisePicker.pick(name);
  }

  async openSchedule(): Promise<void> {
    await this.tap(this.ids.schedule);
  }

  async clearDate(): Promise<void> {
    await this.tap(this.ids.clearDate);
  }

  async duplicate(): Promise<void> {
    await this.tap(this.ids.duplicate);
  }

  async reorderExercises(): Promise<void> {
    await this.tap(this.ids.reorderExercises);
  }

  async remove(): Promise<void> {
    await this.tap(this.ids.remove);
  }
}

class ReorderSheet extends Sheet<typeof ids.reorder> {
  constructor() {
    super(ids.reorder);
  }

  row(index: number): ChainablePromiseElement {
    return this.element(ids.reorder.row(index));
  }

  handle(index: number): ChainablePromiseElement {
    return this.element(ids.reorder.rowHandle(index));
  }
}

class ProgramFormScreen extends Screen {
  readonly name = new TextField(ids.name, inForm);
  readonly discardSheet = new ConfirmSheet(ids.discard);
  readonly resetsWorkoutSheet = new ConfirmSheet(testIds.programs.edit.resetsWorkout);
  readonly datePicker = new Sheet(ids.datePicker);
  readonly restMenu = new ActionSheet(ids.restMenu);
  readonly reorder = new ReorderSheet();

  constructor() {
    super(ids.scroll, { loading: testIds.programs.edit.loading, ...inForm });
  }

  get error(): ChainablePromiseElement {
    return this.element(ids.error);
  }

  get dayNameError(): ChainablePromiseElement {
    return this.element(ids.dayNameError);
  }

  get noDaysError(): ChainablePromiseElement {
    return this.element(ids.noDaysError);
  }

  get invalidNumbersError(): ChainablePromiseElement {
    return this.element(ids.invalidNumbersError);
  }

  get orphanedExercisesError(): ChainablePromiseElement {
    return this.element(ids.orphanedExercisesError);
  }

  get loadError(): ChainablePromiseElement {
    return this.element(testIds.programs.edit.loadError);
  }

  get dayNotFound(): ChainablePromiseElement {
    return this.element(testIds.programs.edit.dayNotFound);
  }

  day(dayIndex: number): ProgramFormDay {
    return new ProgramFormDay(dayIndex);
  }

  async addDay(): Promise<void> {
    await this.tap(ids.addDay);
  }

  async setRest(dayIndex: number, exerciseIndex: number, seconds: number): Promise<void> {
    await this.tap(ids.day(dayIndex).exercise(exerciseIndex).rest);
    await this.restMenu.waitForDisplayed();
    await this.tap(ids.restMenu.option(seconds));
  }

  async reorderDays(): Promise<void> {
    await this.tap(ids.reorderDays);
  }

  async save(): Promise<void> {
    await this.tap(ids.save);
  }
}

export const programFormScreen = new ProgramFormScreen();
