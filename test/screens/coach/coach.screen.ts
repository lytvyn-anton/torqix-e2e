import { ActionSheet, ConfirmSheet, type SheetItem } from '../../components/sheets';
import { Component } from '../../core/component';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.coach;

export class ProposalCard extends Component {
  readonly deleteSheet: ConfirmSheet;
  private readonly ids: ReturnType<typeof ids.proposal>;

  constructor(readonly messageId: string) {
    super(ids.proposal(messageId).root, { scrollable: ids.messageList });
    this.ids = ids.proposal(messageId);
    this.deleteSheet = new ConfirmSheet(this.ids.deleteSheet);
  }

  get error(): ChainablePromiseElement {
    return this.element(this.ids.error);
  }

  async apply(): Promise<void> {
    await this.tap(this.ids.apply);
  }

  async discard(): Promise<void> {
    await this.tap(this.ids.discard);
  }

  async delete(): Promise<void> {
    await this.tap(this.ids.delete);
    await this.deleteSheet.waitForDisplayed();
    await this.deleteSheet.confirm();
  }
}

class HistorySheet extends ActionSheet<{ root: string; backdrop: string; cancel: string }> {
  constructor() {
    super({ ...ids.historySheet, cancel: ids.historySheet.close });
  }

  get empty(): ChainablePromiseElement {
    return this.element(ids.historySheet.empty);
  }

  get error(): ChainablePromiseElement {
    return this.element(ids.historySheet.error);
  }

  async waitForLoaded(): Promise<this> {
    await this.waitForDisplayed();
    await this.element(ids.historySheet.loading).waitForDisplayed({ reverse: true });
    return this;
  }

  async openConversation(conversationId: string): Promise<void> {
    await this.tap(ids.historySheet.row(conversationId));
  }
}

export type CoachAction = SheetItem<typeof ids.menu>;

class CoachScreen extends Screen {
  readonly menu = new ActionSheet(ids.menu);
  readonly deleteSheet = new ConfirmSheet(ids.deleteSheet);
  readonly history = new HistorySheet();

  constructor() {
    super(ids.screen, { loading: ids.loading });
  }

  get empty(): ChainablePromiseElement {
    return this.element(ids.empty);
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }

  get messageList(): ChainablePromiseElement {
    return this.element(ids.messageList);
  }

  get sendButton(): ChainablePromiseElement {
    return this.element(ids.send);
  }

  proposal(messageId: string): ProposalCard {
    return new ProposalCard(messageId);
  }

  async send(message: string): Promise<void> {
    await this.type(ids.composerInput, message);
    await this.tap(ids.send);
  }

  async choose(action: CoachAction): Promise<void> {
    await this.tap(ids.menuButton);
    await this.menu.select(action);
  }

  async deleteConversation(): Promise<void> {
    await this.choose('deleteConversation');
    await this.deleteSheet.waitForDisplayed();
    await this.deleteSheet.confirm();
  }
}

export const coachScreen = new CoachScreen();
