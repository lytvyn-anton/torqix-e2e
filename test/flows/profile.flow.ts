import type { Profile } from '#data/profiles';
import { accountMenu, profileScreen } from '#screens';

export async function openProfile(): Promise<typeof profileScreen> {
  await accountMenu.openProfile();
  return profileScreen.waitForLoaded();
}

/** Opens Profile, fills in every field and saves. */
export async function changeProfile(profile: Profile): Promise<void> {
  await openProfile();
  await profileScreen.fill(profile);
  await profileScreen.save();
  // Profile closes itself only after a successful save; a failed one keeps it open.
  await profileScreen.waitForHidden();
}
