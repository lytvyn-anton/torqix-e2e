import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.progress.exercise;

class ExerciseProgressScreen extends Screen {
  constructor() {
    super(ids.screen, { loading: ids.loading, scrollable: true });
  }
}

export const exerciseProgressScreen = new ExerciseProgressScreen();
