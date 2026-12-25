import { ConfirmSheet } from '#components/sheets';
import { Component } from '#core/component';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';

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

class CoachScreen extends Screen {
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

  proposal(messageId: string): ProposalCard {
    return new ProposalCard(messageId);
  }

  async send(message: string): Promise<void> {
    await this.type(ids.composerInput, message);
    await this.tap(ids.send);
  }
}

export const coachScreen = new CoachScreen();
