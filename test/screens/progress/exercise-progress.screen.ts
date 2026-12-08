import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.progress.exercise;

class ExerciseProgressScreen extends Screen {
  constructor() {
    super(ids.screen, { loading: ids.loading, scrollable: true });
  }

  get empty(): ChainablePromiseElement {
    return this.element(ids.empty);
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }

  get list(): ChainablePromiseElement {
    return this.element(ids.list);
  }

  get chart(): ChainablePromiseElement {
    return this.element(ids.chart.root);
  }

  get insufficientData(): ChainablePromiseElement {
    return this.element(ids.chart.insufficientData);
  }

  chartTab(metric: string): ChainablePromiseElement {
    return this.element(ids.chart.tab(metric));
  }

  entry(entryId: string): ChainablePromiseElement {
    return this.element(ids.row(entryId));
  }

  async showMetric(metric: string): Promise<void> {
    await this.tap(ids.chart.tab(metric));
  }
}

export const exerciseProgressScreen = new ExerciseProgressScreen();
