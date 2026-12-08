import { ActionSheet, ConfirmSheet, type SheetItem } from '../../components/sheets';
import { Component } from '../../core/component';
import { testIds } from '../../core/test-ids';

type RowIds = ReturnType<typeof testIds.journal.list.row>;

const menuOf = (ids: RowIds) => ({
  ...ids.menu,
  makeCurrent: ids.makeCurrent,
  archive: ids.archive,
  unarchive: ids.unarchive,
  delete: ids.delete,
});

export type JournalRowAction = SheetItem<ReturnType<typeof menuOf>>;

export class JournalRow extends Component {
  readonly menu: ActionSheet<ReturnType<typeof menuOf>>;
  readonly deleteSheet: ConfirmSheet;
  private readonly ids: RowIds;

  constructor(readonly journalId: string) {
    const ids = testIds.journal.list.row(journalId);
    super(ids.root, { scrollable: testIds.journal.list.list });
    this.ids = ids;
    this.menu = new ActionSheet(menuOf(ids));
    this.deleteSheet = new ConfirmSheet(ids.deleteSheet);
  }

  get currentBadge(): ChainablePromiseElement {
    return this.element(this.ids.current);
  }

  get statusError(): ChainablePromiseElement {
    return this.element(this.ids.statusError);
  }

  async open(): Promise<void> {
    await this.tap(this.ids.open);
  }

  async choose(action: JournalRowAction): Promise<void> {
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
