import { Component, type ComponentOptions } from '#core/component';
import { TextField, type TextFieldIds } from '#components/text-field';

export interface ExerciseEditorIds {
  root: string;
  setCount: string;
  remove: string;
  addSet: string;
  addWarmup: string;
  deleteSet(setIndex: number): string;
  setNumber(setIndex: number): string;
  reps(setIndex: number): TextFieldIds;
  weight(setIndex: number): TextFieldIds;
}

export interface SetValues {
  reps?: number;
  weight?: number;
}

export class ExerciseEditor extends Component {
  constructor(
    private readonly ids: ExerciseEditorIds,
    options?: ComponentOptions,
  ) {
    super(ids.root, options);
  }

  get setCount(): ChainablePromiseElement {
    return this.element(this.ids.setCount);
  }

  setNumber(setIndex: number): ChainablePromiseElement {
    return this.element(this.ids.setNumber(setIndex));
  }

  reps(setIndex: number): TextField {
    return new TextField(this.ids.reps(setIndex), this.options);
  }

  weight(setIndex: number): TextField {
    return new TextField(this.ids.weight(setIndex), this.options);
  }

  async fillSet(setIndex: number, { reps, weight }: SetValues): Promise<void> {
    if (reps !== undefined) await this.reps(setIndex).fill(reps);
    if (weight !== undefined) await this.weight(setIndex).fill(weight);
  }

  async addSet(): Promise<void> {
    await this.tap(this.ids.addSet);
  }

  async addWarmup(): Promise<void> {
    await this.tap(this.ids.addWarmup);
  }

  async deleteSet(setIndex: number): Promise<void> {
    await this.tap(this.ids.deleteSet(setIndex));
  }

  async remove(): Promise<void> {
    await this.tap(this.ids.remove);
  }
}
