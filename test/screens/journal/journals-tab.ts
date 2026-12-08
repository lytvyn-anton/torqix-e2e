import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';
import { JournalRow } from '#screens/journal/journal-row';

const ids = testIds.journal.list;

class JournalsTab extends Screen {
  constructor() {
    super([ids.list, ids.empty, ids.loadError], { loading: ids.loading, scrollable: ids.list });
  }

  get empty(): ChainablePromiseElement {
    return this.element(ids.empty);
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }

  get archivedHeading(): ChainablePromiseElement {
    return this.element(ids.archivedHeading);
  }

  row(journalId: string): JournalRow {
    return new JournalRow(journalId);
  }

  async rowByName(name: string): Promise<JournalRow> {
    return this.row(await this.entityIdByText(ids.row('').root, name));
  }
}

export const journalsTab = new JournalsTab();
