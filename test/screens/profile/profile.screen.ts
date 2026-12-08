import { ChipField, OptionGroup } from '../../components/choice';
import { ConfirmSheet } from '../../components/sheets';
import { TextField } from '../../components/text-field';
import { type ComponentOptions } from '../../core/component';
import { Screen } from '../../core/screen';
import { testIds } from '../../core/test-ids';

const ids = testIds.profile.screen;
const inForm: ComponentOptions = { scrollable: true };

export interface BodyMetrics {
  age?: number;
  height?: number;
  weight?: number;
}

class ProfileScreen extends Screen {
  readonly age = new TextField(ids.age, inForm);
  readonly height = new TextField(ids.height, inForm);
  readonly weight = new TextField(ids.weight, inForm);
  readonly goal = new OptionGroup(ids.goal, inForm);
  readonly level = new OptionGroup(ids.level, inForm);
  readonly location = new OptionGroup(ids.location, inForm);
  readonly equipment = new OptionGroup(ids.equipment, inForm);
  readonly split = new OptionGroup(ids.split, inForm);
  readonly availableDaysPerWeek = new ChipField(ids.availableDaysPerWeek, inForm);
  readonly sessionMinutes = new ChipField(ids.sessionMinutes, inForm);
  readonly preferredProgramWeeks = new ChipField(ids.preferredProgramWeeks, inForm);
  readonly defaultRest = new ChipField(ids.defaultRest, inForm);
  readonly discardSheet = new ConfirmSheet(ids.discard);

  constructor() {
    super(ids.sectionBody, { loading: ids.loading, ...inForm });
  }

  get loadError(): ChainablePromiseElement {
    return this.element(ids.loadError);
  }

  get restAlertsLate(): ChainablePromiseElement {
    return this.element(ids.restAlertsLate);
  }

  async fillBody({ age, height, weight }: BodyMetrics): Promise<void> {
    if (age !== undefined) await this.age.fill(age);
    if (height !== undefined) await this.height.fill(height);
    if (weight !== undefined) await this.weight.fill(weight);
  }

  async allowRestAlerts(): Promise<void> {
    await this.tap(ids.restAlertsAllow);
  }

  async signOutFromLoadError(): Promise<void> {
    await this.tap(ids.loadErrorSignOut);
  }

  async save(): Promise<void> {
    await this.tap(ids.save);
  }
}

export const profileScreen = new ProfileScreen();
