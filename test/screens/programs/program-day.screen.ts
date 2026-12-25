import { Component } from '#core/component';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.programs.day;

class ProgramDayExercise extends Component {
  private readonly ids: ReturnType<typeof ids.exercise>;

  constructor(exerciseId: string) {
    super(ids.exercise(exerciseId).root, { scrollable: true });
    this.ids = ids.exercise(exerciseId);
  }

  set(setIndex: number): ChainablePromiseElement {
    return this.element(this.ids.set(setIndex));
  }
}

class ProgramDayScreen extends Screen {
  constructor() {
    super(ids.screen, { loading: ids.loading, scrollable: true });
  }

  exerciseByName(name: string): Promise<ProgramDayExercise> {
    return this.entityIdByText(ids.exercise('').root, name).then(
      (id) => new ProgramDayExercise(id),
    );
  }
}

export const programDayScreen = new ProgramDayScreen();
