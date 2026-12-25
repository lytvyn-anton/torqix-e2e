import { ExerciseEditor } from '#components/exercise-editor';
import { exercisePicker } from '#components/exercise-picker';
import { ConfirmSheet } from '#components/sheets';
import { TextField } from '#components/text-field';
import { Component, type ComponentOptions } from '#core/component';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.journal.form;
const inForm: ComponentOptions = { scrollable: true };

export class JournalFormDay extends Component {
  private readonly ids: ReturnType<typeof ids.day>;

  constructor(readonly dayIndex: number) {
    super(ids.day(dayIndex).root, inForm);
    this.ids = ids.day(dayIndex);
  }

  get nameError(): ChainablePromiseElement {
    return this.element(this.ids.nameError);
  }

  exercise(exerciseIndex: number): ExerciseEditor {
    return new ExerciseEditor(this.ids.exercise(exerciseIndex), inForm);
  }

  async addExercise(name: string): Promise<void> {
    await this.tap(this.ids.addExercise);
    await exercisePicker.waitForDisplayed();
    await exercisePicker.pick(name);
  }

  async remove(): Promise<void> {
    await this.tap(this.ids.remove);
  }
}

class JournalFormScreen extends Screen {
  readonly name = new TextField(ids.name, inForm);
  readonly discardSheet = new ConfirmSheet(ids.discard);

  constructor() {
    // The name field stands in for the screen's container, which has no testID in the app yet. Until
    // it has one, do not use `waitForHidden` here: the field scrolls out of view.
    super(ids.name.root, {
      loading: [testIds.journal.create.loading, testIds.journal.edit.loading],
      ...inForm,
    });
  }

  get error(): ChainablePromiseElement {
    return this.element(ids.error);
  }

  get invalidNumbersError(): ChainablePromiseElement {
    return this.element(ids.invalidNumbersError);
  }

  get orphanedExercisesError(): ChainablePromiseElement {
    return this.element(ids.orphanedExercisesError);
  }

  get loadError(): ChainablePromiseElement {
    return this.element(testIds.journal.create.loadError);
  }

  day(dayIndex: number): JournalFormDay {
    return new JournalFormDay(dayIndex);
  }

  async addDay(): Promise<void> {
    await this.tap(ids.addDay);
  }

  async save(): Promise<void> {
    await this.tap(ids.save);
  }
}

export const journalFormScreen = new JournalFormScreen();
