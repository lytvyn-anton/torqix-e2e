import { Sheet } from '#components/sheets';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

const ids = testIds.journal.pickProgram;

class JournalPickProgramScreen extends Screen {
  constructor() {
    // `screen` is rendered only around a non-empty list; the empty and error states have their own roots.
    super([ids.screen, ids.empty, ids.loadError], { loading: ids.loading, scrollable: ids.list });
  }

  get empty(): ChainablePromiseElement {
    return this.element(ids.empty);
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }

  async pick(programId: string): Promise<void> {
    await this.tap(ids.row(programId));
  }

  async pickByName(name: string): Promise<void> {
    await this.pick(await this.entityIdByText(ids.row(''), name));
  }
}

export const journalPickProgramScreen = new JournalPickProgramScreen();
export const pickProgramOrBlankSheet = new Sheet(testIds.journal.pickProgramOrBlankSheet);
