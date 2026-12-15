import { Component, Fragment, type ComponentOptions } from '#core/component';
import { TextField } from '#components/text-field';

export type ChoiceValue = string | number;

export interface OptionGroupIds {
  option(value: ChoiceValue): string;
}

export class OptionGroup extends Fragment {
  constructor(
    private readonly ids: OptionGroupIds,
    options?: ComponentOptions,
  ) {
    super(options);
  }

  option(value: ChoiceValue): ChainablePromiseElement {
    return this.element(this.ids.option(value));
  }

  /** The option, scrolled into view first (for assertions). */
  revealedOption(value: ChoiceValue): Promise<WebdriverIO.Element> {
    return this.reveal(this.ids.option(value));
  }

  /** Whether the form offers the option at all, on screen or further down. */
  offers(value: ChoiceValue): Promise<boolean> {
    return this.isReachable(this.ids.option(value));
  }

  async select(value: ChoiceValue): Promise<void> {
    await this.tap(this.ids.option(value));
  }
}

export interface ChipFieldIds {
  root: string;
  custom: string;
  error: string;
  chip(value: ChoiceValue): string;
}

export class ChipField extends Component {
  private readonly input: TextField;

  constructor(
    private readonly ids: ChipFieldIds,
    options?: ComponentOptions,
  ) {
    super(ids.custom, options);
    this.input = new TextField({ root: ids.root, error: ids.error }, options);
  }

  get error(): ChainablePromiseElement {
    return this.input.error;
  }

  chip(value: ChoiceValue): ChainablePromiseElement {
    return this.element(this.ids.chip(value));
  }

  /** The chip, scrolled into view first (for assertions). */
  revealedChip(value: ChoiceValue): Promise<WebdriverIO.Element> {
    return this.reveal(this.ids.chip(value));
  }

  async select(value: ChoiceValue): Promise<void> {
    await this.tap(this.ids.chip(value));
  }

  async enterCustom(value: ChoiceValue): Promise<void> {
    await this.tap(this.ids.custom);
    await this.input.fill(value);
  }

  customValue(): Promise<string> {
    return this.input.value();
  }
}
