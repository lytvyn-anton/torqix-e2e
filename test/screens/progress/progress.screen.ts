import { Component, type ComponentOptions } from '#core/component';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.progress;
const scrollable: ComponentOptions = { scrollable: true };

class VolumeCard extends Component {
  constructor() {
    super(ids.volume.root, scrollable);
  }

  get value(): ChainablePromiseElement {
    return this.element(ids.volume.value);
  }

  get change(): ChainablePromiseElement {
    return this.element(ids.volume.change);
  }

  get currentBar(): ChainablePromiseElement {
    return this.element(ids.volume.barCurrent);
  }
}

class MusclesCard extends Component {
  constructor() {
    super(ids.muscles.root, scrollable);
  }

  get hint(): ChainablePromiseElement {
    return this.element(ids.muscles.hint);
  }

  muscle(group: string): ChainablePromiseElement {
    return this.element(ids.muscles.muscle(group));
  }
}

const screen = ids.screen;

class ProgressScreen extends Screen {
  readonly volume = new VolumeCard();
  readonly muscles = new MusclesCard();

  constructor() {
    super([screen.list, screen.empty, screen.loadError], {
      loading: screen.loading,
      ...scrollable,
    });
  }

  get empty(): ChainablePromiseElement {
    return this.element(screen.empty);
  }

  get loadError(): ChainablePromiseElement {
    return this.element(screen.loadError);
  }

  range(range: string): ChainablePromiseElement {
    return this.element(screen.range.option(range));
  }

  rowMeta(exerciseId: string): ChainablePromiseElement {
    return this.element(screen.row(exerciseId).meta);
  }

  rowChange(exerciseId: string): ChainablePromiseElement {
    return this.element(screen.row(exerciseId).change);
  }

  async selectRange(range: string): Promise<void> {
    await this.tap(screen.range.option(range));
  }

  async openExercise(exerciseId: string): Promise<void> {
    await this.tap(screen.row(exerciseId).root);
  }

  async openExerciseByName(name: string): Promise<void> {
    await this.openExercise(await this.entityIdByText(screen.row('').root, name));
  }
}

export const progressScreen = new ProgressScreen();
