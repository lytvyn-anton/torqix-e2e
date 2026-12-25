import { AddMenu } from '#components/add-menu';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';
import { journalsTab } from '#screens/journal/journals-tab';
import { ProgramCard } from '#screens/programs/program-card';

const ids = testIds.programs.list;

class ProgramsScreen extends Screen {
  readonly add = new AddMenu(ids.add);

  constructor() {
    // `screen` is rendered only around a non-empty list; the empty and error states have their own roots.
    super([ids.screen, ids.empty, ids.loadError], { loading: ids.loading, scrollable: ids.list });
  }

  get empty(): ChainablePromiseElement {
    return this.element(ids.empty);
  }

  get createButton(): ChainablePromiseElement {
    return this.element(ids.emptyCta);
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }

  get archivedHeading(): ChainablePromiseElement {
    return this.element(ids.archivedHeading);
  }

  async showPrograms(): Promise<this> {
    await this.tap(ids.tabs.programs);
    return this.waitForLoaded();
  }

  async showJournals(): Promise<typeof journalsTab> {
    await this.tap(ids.tabs.journals);
    return journalsTab.waitForLoaded();
  }

  async createFromEmptyState(): Promise<void> {
    await this.tap(ids.emptyCta);
  }

  async generateFromEmptyState(): Promise<void> {
    await this.tap(ids.emptyGenerateCta);
  }

  card(programId: string): ProgramCard {
    return new ProgramCard(programId);
  }

  async cardByName(name: string): Promise<ProgramCard> {
    return this.card(await this.entityIdByText(ids.card('').root, name));
  }
}

export const programsScreen = new ProgramsScreen();
