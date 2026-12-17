import { Component, Fragment } from '#core/component';
import { testIds } from '#core/test-ids';
import { ActionSheet } from '#components/sheets';

export type Tab = keyof typeof testIds.app.tabs;

class TabBar extends Fragment {
  // Public: Fragment's constructor is protected.
  public constructor() {
    super();
  }

  tab(tab: Tab): ChainablePromiseElement {
    return this.element(testIds.app.tabs[tab]);
  }

  async open(tab: Tab): Promise<void> {
    await this.tap(testIds.app.tabs[tab]);
  }
}

class Header extends Fragment {
  // Public: Fragment's constructor is protected.
  public constructor() {
    super();
  }

  /** The back button of the open stack screen. */
  async back(): Promise<void> {
    await this.tap(testIds.app.header.back);
  }
}

class Toast extends Component {
  constructor() {
    super(testIds.app.toast.banner);
  }

  get message(): ChainablePromiseElement {
    return this.element(testIds.app.toast.message);
  }

  async waitForMessage(): Promise<string> {
    await this.waitForDisplayed();
    return this.textOf(testIds.app.toast.message);
  }
}

class ErrorFallback extends Component {
  constructor() {
    super(testIds.app.errorFallback.root);
  }

  async retry(): Promise<void> {
    await this.tap(testIds.app.errorFallback.retry);
  }
}

const account = testIds.profile.accountMenu;

class AccountMenu extends ActionSheet<typeof account> {
  constructor() {
    super(account);
  }

  async open(): Promise<this> {
    await this.tap(testIds.profile.avatarButton);
    return this.waitForDisplayed();
  }

  async openProfile(): Promise<void> {
    await (await this.open()).select('profile');
  }

  async openSettings(): Promise<void> {
    await (await this.open()).select('settings');
  }
}

export const tabBar = new TabBar();
export const header = new Header();
export const toast = new Toast();
export const errorFallback = new ErrorFallback();
export const accountMenu = new AccountMenu();
