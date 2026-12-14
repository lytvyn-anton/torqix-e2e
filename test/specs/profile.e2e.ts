import { expect } from '@wdio/globals';
import { qase } from 'wdio-qase-reporter';
import { expectChecked } from '#core/matchers';
import { allEquipment, type Profile } from '#data/profiles';
import { resetApp } from '#flows/app.flow';
import { signIn, signOut } from '#flows/auth.flow';
import { openProfile, profileToChangeTo, saveNewProfile } from '#flows/profile.flow';
import { homeScreen, profileScreen } from '#screens';

/** Every field of the open Profile screen shows `profile`. */
async function expectProfile(profile: Profile): Promise<void> {
  await expect(await profileScreen.age.revealed()).toHaveText(String(profile.age));
  await expect(await profileScreen.height.revealed()).toHaveText(String(profile.height));
  await expect(await profileScreen.weight.revealed()).toHaveText(String(profile.weight));
  await expectChecked(await profileScreen.goal.revealedOption(profile.goal));
  await expectChecked(await profileScreen.level.revealedOption(profile.level));
  await expectChecked(await profileScreen.availableDaysPerWeek.revealedChip(profile.daysPerWeek));
  await expectChecked(await profileScreen.sessionMinutes.revealedChip(profile.sessionMinutes));
  await expectChecked(await profileScreen.preferredProgramWeeks.revealedChip(profile.programWeeks));
  await expectChecked(await profileScreen.defaultRest.revealedChip(profile.restSeconds));
  await expectChecked(await profileScreen.location.revealedOption(profile.location));
  if (profile.equipment) {
    for (const item of allEquipment) {
      const option = await profileScreen.equipment.revealedOption(item);
      await expectChecked(option, profile.equipment.includes(item));
    }
  }
  await expectChecked(await profileScreen.split.revealedOption(profile.split));
}

describe('Profile', () => {
  beforeEach(async () => {
    await resetApp();
    await signIn();
  });

  it(qase(12, 'Fill and save profile'), async () => {
    await openProfile();
    const profile = await profileToChangeTo();

    await profileScreen.fill(profile);
    await profileScreen.save();

    // A successful save closes Profile by itself, with no discard prompt; a fresh open shows the stored values.
    // The "Profile updated" toast is not checked: it lasts a second or two and leaves with the screen.
    await profileScreen.waitForHidden();
    await expect(profileScreen.discardSheet.root).not.toBeDisplayed();
    await expect(homeScreen.root).toBeDisplayed();
    await openProfile();
    await expectProfile(profile);
  });

  it(qase(13, 'Profile data persists across sign-out and sign-in'), async () => {
    const profile = await saveNewProfile();

    await signOut();
    await signIn();
    await openProfile();

    await expectProfile(profile);
  });
});
