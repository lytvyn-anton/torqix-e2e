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
}

export const progressScreen = new ProgressScreen();
