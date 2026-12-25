import { env } from '#config/env';

/** A set of a program (its target) or of a journal (what was lifted). */
export interface NewSet {
  reps: number;
  weight: number | null;
}

export interface NewExercise {
  /** Its name in the app's shared exercise catalog. */
  name: string;
  sets: readonly NewSet[];
}

export interface NewProgramExercise extends NewExercise {
  /** Rest between sets; the app's default without it. */
  restSeconds?: number;
}

export interface NewDay {
  name: string;
  exercises: readonly NewExercise[];
}

export interface NewProgramDay extends NewDay {
  exercises: readonly NewProgramExercise[];
  /** YYYY-MM-DD. */
  scheduledDate: string | null;
}

export interface NewProgram {
  name: string;
  days: readonly NewProgramDay[];
}

export interface NewJournal {
  name: string;
  days: readonly NewDay[];
}

let created = 0;

/** Tells apart items of one run, and those of a run that died before it could be cleaned up after. */
function uniqueName(kind: string): string {
  return `E2E ${kind} run-${env.runId}-${++created}`;
}

/** Today in the time zone of this machine, which the emulator and the simulator share. */
function today(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const benchPress: NewExercise = {
  name: 'Barbell Bench Press',
  sets: [
    { reps: 10, weight: 40 },
    { reps: 8, weight: 50 },
  ],
};
const backSquat: NewExercise = { name: 'Back Squat', sets: [{ reps: 5, weight: 80 }] };

/** A valid program with a workout today and one without a date. Create it with `Account.createProgram`. */
export function program(overrides: Partial<NewProgram> = {}): NewProgram {
  return {
    name: uniqueName('program'),
    days: [
      { name: 'Day A', scheduledDate: today(), exercises: [benchPress] },
      { name: 'Day B', scheduledDate: null, exercises: [backSquat] },
    ],
    ...overrides,
  };
}

/** A valid journal with one day. Create it with `Account.createJournal`. */
export function journal(overrides: Partial<NewJournal> = {}): NewJournal {
  return {
    name: uniqueName('journal'),
    days: [{ name: 'Day A', exercises: [benchPress] }],
    ...overrides,
  };
}
