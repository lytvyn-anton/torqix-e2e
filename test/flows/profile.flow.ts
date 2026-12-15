import { profiles, type Profile } from '#data/profiles';
import { accountMenu, profileScreen } from '#screens';

export async function openProfile(): Promise<typeof profileScreen> {
  await accountMenu.openProfile();
  return profileScreen.waitForLoaded();
}

/**
 * The fixture from `#data/profiles` that differs from the stored profile (told apart by age),
 * so saving it is always a real change on the reused test account. Expects Profile to be open.
 */
export async function profileToChangeTo(): Promise<Profile> {
  return (await profileScreen.age.value()) === String(profiles.gym.age)
    ? profiles.home
    : profiles.gym;
}

/** Opens Profile, saves a profile that differs from the stored one, and returns what was saved. */
export async function saveNewProfile(): Promise<Profile> {
  await openProfile();
  const profile = await profileToChangeTo();
  await profileScreen.fill(profile);
  await profileScreen.save();
  // Profile closes itself only after a successful save; a failed one keeps it open.
  await profileScreen.waitForHidden();
  return profile;
}
