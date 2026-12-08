import { OptionGroup } from '../../components/choice';
import { ActionSheet, ConfirmSheet } from '../../components/sheets';
import { TextField } from '../../components/text-field';
import { Component } from '../../core/component';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.programs.generate;
const scrollable = true;

class GeneratedPreview extends Component {
  constructor() {
    super(ids.preview.name, { scrollable });
  }

  get name(): ChainablePromiseElement {
    return this.element(ids.preview.name);
  }

  get error(): ChainablePromiseElement {
    return this.element(ids.preview.error);
  }

  exercise(exerciseId: string): ChainablePromiseElement {
    return this.element(ids.preview.exercise(exerciseId));
  }

  async save(): Promise<void> {
    await this.tap(ids.preview.save);
  }

  async regenerate(): Promise<void> {
    await this.tap(ids.preview.regenerate);
  }

  async discard(): Promise<void> {
    await this.tap(ids.preview.discard);
  }
}

class ProgramGenerateScreen extends Screen {
  readonly source = new OptionGroup(ids.source, { scrollable });
  readonly daysPerWeek = new TextField(ids.daysPerWeek, { scrollable });
  readonly weeks = new TextField(ids.weeks, { scrollable });
  readonly weightsMenu = new ActionSheet(ids.weightsMenu);
  readonly discardSheet = new ConfirmSheet(ids.discard);
  readonly preview = new GeneratedPreview();

  constructor() {
    super(ids.screen, { scrollable });
  }

  get error(): ChainablePromiseElement {
    return this.element(ids.error);
  }

  get saveError(): ChainablePromiseElement {
    return this.element(ids.saveError);
  }

  get profileScheduleMissing(): ChainablePromiseElement {
    return this.element(ids.profileScheduleMissing);
  }

  get profileScheduleSummary(): ChainablePromiseElement {
    return this.element(ids.profileScheduleSummary);
  }

  get submitButton(): ChainablePromiseElement {
    return this.element(ids.submit);
  }

  async openStartDatePicker(): Promise<void> {
    await this.tap(ids.startDate);
  }

  async useWeightsFrom(journalId: string): Promise<void> {
    await this.tap(ids.weightsJournal);
    await this.weightsMenu.waitForDisplayed();
    await this.tap(ids.weightsMenu.journal(journalId));
  }

  async useNoWeights(): Promise<void> {
    await this.tap(ids.weightsJournal);
    await this.weightsMenu.select('none');
  }

  async goToProfile(): Promise<void> {
    await this.tap(ids.goToProfile);
  }

  async submit(): Promise<void> {
    await this.tap(ids.submit);
  }
}

export const programGenerateScreen = new ProgramGenerateScreen();
