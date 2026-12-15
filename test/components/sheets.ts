import { Component } from '#core/component';

type StructuralKey = 'root' | 'backdrop' | 'cancel' | 'error' | 'panel';

export type SheetItem<T> = Exclude<
  { [K in keyof T]: T[K] extends string ? K : never }[keyof T],
  StructuralKey
>;

export interface SheetIds {
  root: string;
  backdrop?: string;
}

export class Sheet<T extends SheetIds = SheetIds> extends Component {
  // The Record half lets select() index by SheetItem<T> as a string without a cast.
  constructor(protected readonly ids: T & Record<SheetItem<T>, string>) {
    super(ids.root);
  }

  async select(item: SheetItem<T>): Promise<void> {
    await this.waitForDisplayed();
    await this.tap(this.ids[item]);
  }

  async dismiss(): Promise<void> {
    if (!this.ids.backdrop) {
      throw new Error(`${this.toString()} has no backdrop`);
    }
    const backdrop = await this.reveal(this.ids.backdrop);
    const { height } = await backdrop.getSize();
    await backdrop.click({ y: -Math.floor(height / 2) + 40 });
    await this.waitForHidden();
  }
}

export interface ActionSheetIds extends SheetIds {
  backdrop: string;
  cancel: string;
}

export class ActionSheet<T extends ActionSheetIds = ActionSheetIds> extends Sheet<T> {
  async cancel(): Promise<void> {
    await this.tap(this.ids.cancel);
    await this.waitForHidden();
  }
}

export interface ConfirmSheetIds {
  root: string;
  error: string;
  confirm: string;
  keepGoing: string;
}

export class ConfirmSheet extends Component {
  constructor(private readonly ids: ConfirmSheetIds) {
    super(ids.root);
  }

  get error(): ChainablePromiseElement {
    return this.element(this.ids.error);
  }

  async confirm(): Promise<void> {
    await this.tap(this.ids.confirm);
  }

  async keepGoing(): Promise<void> {
    await this.tap(this.ids.keepGoing);
    await this.waitForHidden();
  }
}
