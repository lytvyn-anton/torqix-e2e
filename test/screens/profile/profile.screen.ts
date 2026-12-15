import { ChipField, OptionGroup } from '#components/choice';
import { ConfirmSheet } from '#components/sheets';
import { TextField } from '#components/text-field';
import { timeouts } from '#config/timeouts';
import { type ComponentOptions } from '#core/component';
import { isChecked } from '#core/locators';
import { Screen } from '#core/screen';
import { testIds } from '#core/test-ids';
import { allEquipment, type Equipment, type Profile } from '#data/profiles';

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
    super(ids.sectionBody, {
      loading: ids.loading,
      loadingTimeout: timeouts.screenLoad,
      ...inForm,
    });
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

  /** Fills every field of the form; does not save. */
  async fill(profile: Profile): Promise<void> {
    await this.fillBody(profile);
    // The number pad covers the options below; a half-covered one could take the tap as a digit.
    await this.dismissKeyboard(true);
    await this.goal.select(profile.goal);
    await this.level.select(profile.level);
    await this.availableDaysPerWeek.select(profile.daysPerWeek);
    await this.sessionMinutes.select(profile.sessionMinutes);
    await this.preferredProgramWeeks.select(profile.programWeeks);
    await this.defaultRest.select(profile.restSeconds);
    // Equipment is only rendered for a location that has it, so set the location first.
    await this.location.select(profile.location);
    if (profile.equipment) await this.setEquipment(profile.equipment);
    await this.split.select(profile.split);
  }

  /** Equipment is a multi-select: toggles each item so that exactly `wanted` ends up selected. */
  async setEquipment(wanted: readonly Equipment[]): Promise<void> {
    for (const item of allEquipment) {
      const option = await this.reveal(ids.equipment.option(item));
      if ((await isChecked(option)) !== wanted.includes(item)) await option.click();
    }
  }

  async allowRestAlerts(): Promise<void> {
    await this.tap(ids.restAlertsAllow);
  }

  async signOutFromLoadError(): Promise<void> {
    await this.tap(ids.loadErrorSignOut);
  }

  /** Taps Save. On success the app closes Profile by itself (back to the previous screen). */
  async save(): Promise<void> {
    await this.tap(ids.save);
  }
}

export const profileScreen = new ProfileScreen();
