import { expect } from '@wdio/globals';
import { qase } from 'wdio-qase-reporter';
import { expectChecked, expectDisplayed } from '#core/matchers';
import { Account } from '#data/account';
import { allEquipment, profiles, type Profile } from '#data/profiles';
import { resetApp } from '#flows/app.flow';
import { signInBySession, signOut } from '#flows/auth.flow';
import { changeProfile, openProfile } from '#flows/profile.flow';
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
  } else {
    // The options are shown all together or not at all, so one stands for the group.
    expect(await profileScreen.equipment.offers(allEquipment[0])).toBe(false);
  }
  await expectChecked(await profileScreen.split.revealedOption(profile.split));
}

/** Signs in to an account whose stored profile is `profile`. */
async function signInWithProfile(profile: Profile): Promise<void> {
  const account = await Account.signIn();
  await account.saveProfile(profile);
  await signInBySession(account);
}

describe('Profile', () => {
  beforeEach(async () => {
    await resetApp();
  });

  it(qase(12, 'Fill and save profile'), async () => {
    // From a home profile to a gym one: the equipment options must go away.
    await signInWithProfile(profiles.home);

    await changeProfile(profiles.gym);

    // A successful save closes Profile by itself, with no discard prompt; a fresh open shows the stored values.
    // The "Profile updated" toast is not checked: it lasts a second or two and leaves with the screen.
    await expectDisplayed(profileScreen.discardSheet, false);
    await expectDisplayed(homeScreen);
    await openProfile();
    await expectProfile(profiles.gym);
  });

  it(qase(13, 'Profile data persists across sign-out and sign-in'), async () => {
    await signInWithProfile(profiles.gym);
    await changeProfile(profiles.home);

    await signOut();
    await signInBySession();
    await openProfile();

    await expectProfile(profiles.home);
  });
});
