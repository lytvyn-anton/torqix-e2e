import { Component } from '../core/component';

export interface NoticeIds {
  root: string;
  error: string;
  primary: string;
}

export class Notice extends Component {
  constructor(private readonly ids: NoticeIds) {
    super(ids.root);
  }

  get error(): ChainablePromiseElement {
    return this.element(this.ids.error);
  }

  async proceed(): Promise<void> {
    await this.tap(this.ids.primary);
  }
}
