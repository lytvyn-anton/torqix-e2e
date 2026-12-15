/** Option values are the suffixes of the app's profile testIDs (`profile-goal-<value>` and so on). */
export type Goal = 'lose_weight' | 'build_muscle' | 'improve_endurance' | 'general_fitness';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Location = 'home_bodyweight' | 'home_equipped' | 'gym' | 'outdoor';
export type Equipment =
  'dumbbells' | 'barbell' | 'kettlebell' | 'resistance_bands' | 'pull_up_bar' | 'bench';
export type Split = 'full_body' | 'split' | 'no_preference';

export const allEquipment = [
  'dumbbells',
  'barbell',
  'kettlebell',
  'resistance_bands',
  'pull_up_bar',
  'bench',
] as const satisfies readonly Equipment[];

export interface Profile {
  age: number;
  height: number;
  weight: number;
  goal: Goal;
  level: Level;
  location: Location;
  /** Only shown, and only kept, for `home_equipped`. */
  equipment?: readonly Equipment[];
  split: Split;
  daysPerWeek: number;
  sessionMinutes: number;
  programWeeks: number;
  restSeconds: number;
}

/**
 * Two complete profiles that differ in every field. The test account is reused and keeps its
 * profile between runs, so a test saves whichever of the two is not stored now: the save is
 * always a real change, and a stale value from the previous run cannot make an assertion pass.
 */
export const profiles = {
  gym: {
    age: 31,
    height: 181,
    weight: 82,
    goal: 'build_muscle',
    level: 'intermediate',
    location: 'gym',
    split: 'split',
    daysPerWeek: 4,
    sessionMinutes: 60,
    programWeeks: 8,
    restSeconds: 90,
  },
  home: {
    age: 42,
    height: 172,
    weight: 74,
    goal: 'general_fitness',
    level: 'beginner',
    location: 'home_equipped',
    equipment: ['dumbbells', 'pull_up_bar'],
    split: 'full_body',
    daysPerWeek: 3,
    sessionMinutes: 45,
    programWeeks: 12,
    restSeconds: 120,
  },
} as const satisfies Record<string, Profile>;
