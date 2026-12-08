import { ExerciseEditor } from '../../components/exercise-editor';
import { exercisePicker } from '../../components/exercise-picker';
import { Sheet } from '../../components/sheets';
import { type ComponentOptions } from '../../core/component';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.journal.day;
const inDay: ComponentOptions = { scrollable: ids.scroll };

class JournalDayScreen extends Screen {
  readonly saveDiscardSheet = new Sheet(testIds.journal.saveDiscardSheet);
  readonly restoreDraftSheet = new Sheet(testIds.journal.restoreDraftSheet);

  constructor() {
    super(ids.screen, { loading: ids.loading, ...inDay });
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }

  get invalidNumbersError(): ChainablePromiseElement {
    return this.element(ids.invalidNumbersError);
  }

  get saveError(): ChainablePromiseElement {
    return this.element(ids.saveError);
  }

  exercise(exerciseIndex: number): ExerciseEditor {
    return new ExerciseEditor(ids.exercise(exerciseIndex), inDay);
  }

  exerciseProgress(exerciseIndex: number): ChainablePromiseElement {
    return this.element(ids.exercise(exerciseIndex).progress);
  }

  async addExercise(name: string): Promise<void> {
    await this.tap(ids.addExercise);
    await exercisePicker.waitForDisplayed();
    await exercisePicker.pick(name);
  }

  async save(): Promise<void> {
    await this.tap(ids.save);
  }
}

export const journalDayScreen = new JournalDayScreen();
