import { Component } from '../core/component';
import { testIds } from '../core/test-ids';

const ids = testIds.exercises.picker;

class ExercisePicker extends Component {
  constructor() {
    super(ids.root);
  }

  filter(group: string): ChainablePromiseElement {
    return this.element(ids.filter(group));
  }

  async search(query: string): Promise<void> {
    await this.type(ids.search, query);
  }

  async applyFilter(group: string): Promise<void> {
    await this.tap(ids.filter(group));
  }

  async pick(name: string): Promise<void> {
    await this.search(name);
    await this.tap(ids.item(await this.entityIdByText(ids.item(''), name)));
    await this.waitForHidden();
  }

  async createCustom(name: string): Promise<void> {
    await this.search(name);
    await this.tap(ids.create);
    await this.element(ids.creating).waitForDisplayed({ reverse: true });
  }

  async close(): Promise<void> {
    await this.tap(ids.close);
    await this.waitForHidden();
  }
}

export const exercisePicker = new ExercisePicker();
