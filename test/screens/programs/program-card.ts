import { ActionSheet, ConfirmSheet, type SheetItem } from '../../components/sheets';
import { Component } from '../../core/component';
import { testIds } from '../../core/test-ids';

type CardIds = ReturnType<typeof testIds.programs.list.card>;

const menuOf = (ids: CardIds) => ({
  ...ids.menu,
  makeCurrent: ids.makeCurrent,
  startJournal: ids.startJournal,
  toggleStatus: ids.toggleStatus,
  edit: ids.edit,
  delete: ids.delete,
});

export type ProgramCardAction = SheetItem<ReturnType<typeof menuOf>>;

export class ProgramCard extends Component {
  readonly menu: ActionSheet<ReturnType<typeof menuOf>>;
  readonly deleteSheet: ConfirmSheet;
  private readonly ids: CardIds;

  constructor(readonly programId: string) {
    const ids = testIds.programs.list.card(programId);
    super(ids.root, { scrollable: testIds.programs.list.list });
    this.ids = ids;
    this.menu = new ActionSheet(menuOf(ids));
    this.deleteSheet = new ConfirmSheet(ids.deleteSheet);
  }

  get currentBadge(): ChainablePromiseElement {
    return this.element(this.ids.current);
  }

  get count(): ChainablePromiseElement {
    return this.element(this.ids.count);
  }

  async open(): Promise<void> {
    await this.tap(this.ids.open);
  }

  async choose(action: ProgramCardAction): Promise<void> {
    await this.tap(this.ids.menuButton);
    await this.menu.select(action);
  }

  async delete(): Promise<void> {
    await this.choose('delete');
    await this.deleteSheet.waitForDisplayed();
    await this.deleteSheet.confirm();
    await this.waitForHidden();
  }
}
