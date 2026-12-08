import { Component, type ComponentOptions } from '../core/component';

export interface TextFieldIds {
  root: string;
  error: string;
}

export class TextField extends Component {
  constructor(
    private readonly ids: TextFieldIds,
    options?: ComponentOptions,
  ) {
    super(ids.root, options);
  }

  get error(): ChainablePromiseElement {
    return this.element(this.ids.error);
  }

  async fill(value: string | number): Promise<void> {
    await this.type(this.ids.root, String(value));
  }

  async clear(): Promise<void> {
    await (await this.reveal(this.ids.root)).clearValue();
  }

  value(): Promise<string> {
    return this.textOf(this.ids.root);
  }
}
