import { Component } from '#core/component';
import { Sheet, type SheetItem } from '#components/sheets';

export interface AddMenuIds {
  button: string;
  menu: { root: string; backdrop: string; panel: string };
  generate: string;
  create: string;
  journalFromProgram: string;
  journalBlank: string;
  askCoach: string;
}

const itemsOf = ({ menu, button: _button, ...items }: AddMenuIds) => ({ ...menu, ...items });

export type AddMenuItem = SheetItem<ReturnType<typeof itemsOf>>;

export class AddMenu extends Component {
  private readonly sheet: Sheet<ReturnType<typeof itemsOf>>;

  constructor(private readonly ids: AddMenuIds) {
    super(ids.button);
    this.sheet = new Sheet(itemsOf(ids));
  }

  async choose(item: AddMenuItem): Promise<void> {
    await this.tap(this.ids.button);
    await this.sheet.select(item);
  }

  async openAndDismiss(): Promise<void> {
    await this.tap(this.ids.button);
    await this.sheet.dismiss();
  }
}
