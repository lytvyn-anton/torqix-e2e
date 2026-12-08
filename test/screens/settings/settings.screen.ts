import { ConfirmSheet } from '../../components/sheets';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.settings;

export type ThemeMode = 'light' | 'dark' | 'system';
export type Language = 'en' | 'uk' | 'pl';

class SettingsScreen extends Screen {
  readonly signOutSheet = new ConfirmSheet(ids.signOutSheet);

  constructor() {
    super(ids.screen, { scrollable: true });
  }

  get accountEmail(): ChainablePromiseElement {
    return this.element(ids.accountEmail);
  }

  theme(mode: ThemeMode): ChainablePromiseElement {
    return this.element(ids.theme(mode));
  }

  language(language: Language): ChainablePromiseElement {
    return this.element(ids.language(language));
  }

  async selectTheme(mode: ThemeMode): Promise<void> {
    await this.tap(ids.theme(mode));
  }

  async selectLanguage(language: Language): Promise<void> {
    await this.tap(ids.language(language));
  }

  async requestSignOut(): Promise<void> {
    await this.tap(ids.signOut);
    await this.signOutSheet.waitForDisplayed();
  }
}

export const settingsScreen = new SettingsScreen();
