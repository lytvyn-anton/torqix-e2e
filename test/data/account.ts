import { env } from '#config/env';
import type { NewDay, NewJournal, NewProgram } from '#data/factories';
import type { Profile } from '#data/profiles';
import { users, type Credentials } from '#data/users';

/** What the backend made of a factory's item: the ids are the ones in the app's testIDs. */
export interface Created {
  id: string;
  /** In the order they were given. */
  days: readonly { id: string; name: string }[];
}

/** A program as the backend holds it. */
export interface StoredProgram extends NewProgram {
  status: 'active' | 'archived';
}

interface ProgramRow {
  name: string;
  status: StoredProgram['status'];
  program_days: {
    name: string;
    scheduled_date: string | null;
    program_day_exercises: {
      rest_seconds: number | null;
      exercises: { name: string };
      program_day_sets: { reps: number; weight: number | null }[];
    }[];
  }[];
}

interface Request {
  method?: 'GET' | 'POST';
  body?: unknown;
  accessToken?: string;
  prefer?: string;
}

/**
 * Calls the Supabase project of the build under test. An error carries only the status and the
 * error code: the request and the response can hold credentials, and errors reach the public job summary.
 */
async function request(
  what: string,
  path: string,
  { method = 'POST', body, accessToken, prefer }: Request,
): Promise<unknown> {
  const response = await fetch(new URL(path, env.required('E2E_SUPABASE_URL')), {
    method,
    headers: {
      apikey: env.required('E2E_SUPABASE_ANON_KEY'),
      'Content-Type': 'application/json',
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      ...(prefer && { Prefer: prefer }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const text = await response.text();
  if (!response.ok) {
    const code = /"(?:code|error_code)":\s*"(\w+)"/.exec(text)?.[1];
    throw new Error(`Supabase ${what} failed: HTTP ${response.status}${code ? ` (${code})` : ''}`);
  }
  return text ? JSON.parse(text) : undefined;
}

/**
 * The test account behind the app's back: sets up through the API the state a test starts from.
 * Do it before the app signs in, because the app does not know that its cached data has changed.
 * Each call acts as the signed-in user, so it can only reach the account's own rows.
 */
export class Account {
  private constructor(
    private readonly userId: string,
    private readonly accessToken: string,
    /** Single-use: the app rotates it when it opens the session link (`signInBySession`). */
    readonly refreshToken: string,
  ) {}

  static async signIn({ email, password }: Credentials = users.registered): Promise<Account> {
    const session = (await request('sign-in', '/auth/v1/token?grant_type=password', {
      body: { email, password },
    })) as { access_token?: string; refresh_token?: string; user?: { id: string } };
    if (!session.access_token || !session.refresh_token || !session.user) {
      throw new Error('Supabase sign-in returned no session.');
    }
    return new Account(session.user.id, session.access_token, session.refresh_token);
  }

  /** Deletes the account's programs, journals, chats and own exercises, and empties its profile. */
  async reset(): Promise<void> {
    await this.rpc('reset_my_data');
  }

  /** Overwrites every field of the stored profile. */
  async saveProfile(profile: Profile): Promise<void> {
    await request('profile save', '/rest/v1/profiles', {
      accessToken: this.accessToken,
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        id: this.userId,
        age: profile.age,
        height_cm: profile.height,
        weight_kg: profile.weight,
        goal: profile.goal,
        level: profile.level,
        training_location: profile.location,
        equipment: profile.equipment ?? [],
        split_preference: profile.split,
        available_days_per_week: profile.daysPerWeek,
        session_minutes: profile.sessionMinutes,
        preferred_program_weeks: profile.programWeeks,
        default_rest_seconds: profile.restSeconds,
      },
    });
  }

  async createProgram({ name, days }: NewProgram): Promise<Created> {
    const ids = await this.exerciseIds(days);
    const rows = await this.rpc('create_program', {
      p_user_id: this.userId,
      p_name: name,
      p_source: 'manual',
      p_days: days.map((day) => ({
        name: day.name,
        scheduled_date: day.scheduledDate,
        exercises: day.exercises.map((exercise) => ({
          exercise_id: ids.get(exercise.name),
          set_targets: exercise.sets,
          rest_seconds: exercise.restSeconds,
        })),
      })),
    });
    return this.created(rows, 'program_days', 'program_id');
  }

  /** The account's programs, the oldest first: what the app has really saved. */
  async programs(): Promise<StoredProgram[]> {
    const exercises =
      'program_day_exercises(rest_seconds,exercises(name),program_day_sets(reps,weight))';
    const rows = (await this.select('workout_programs', {
      select: `name,status,program_days(name,scheduled_date,${exercises})`,
      user_id: `eq.${this.userId}`,
      order: 'created_at',
      'program_days.order': 'order_index',
      'program_days.program_day_exercises.order': 'order_index',
      'program_days.program_day_exercises.program_day_sets.order': 'set_index',
    })) as ProgramRow[];
    return rows.map(({ name, status, program_days: days }) => ({
      name,
      status,
      days: days.map((day) => ({
        name: day.name,
        scheduledDate: day.scheduled_date,
        exercises: day.program_day_exercises.map((exercise) => ({
          name: exercise.exercises.name,
          sets: exercise.program_day_sets,
          ...(exercise.rest_seconds !== null && { restSeconds: exercise.rest_seconds }),
        })),
      })),
    }));
  }

  async createJournal({ name, days }: NewJournal): Promise<Created> {
    const ids = await this.exerciseIds(days);
    const rows = await this.rpc('create_journal_with_days', {
      p_user_id: this.userId,
      p_program_id: null,
      p_name: name,
      p_days: days.map((day) => ({
        name: day.name,
        exercises: day.exercises.map((exercise) => ({
          exercise_id: ids.get(exercise.name),
          sets: exercise.sets,
        })),
      })),
    });
    return this.created(rows, 'journal_days', 'journal_id');
  }

  private rpc(name: string, args: object = {}): Promise<unknown> {
    return request(name, `/rest/v1/rpc/${name}`, { accessToken: this.accessToken, body: args });
  }

  private select(table: string, query: Record<string, string>): Promise<unknown> {
    return request(`read of ${table}`, `/rest/v1/${table}?${new URLSearchParams(query)}`, {
      method: 'GET',
      accessToken: this.accessToken,
    });
  }

  /** The create functions return only the item, so its days are read back. */
  private async created(rows: unknown, table: string, parent: string): Promise<Created> {
    const [item] = rows as { id: string }[];
    if (!item) throw new Error(`Supabase created no parent of ${table}.`);
    const days = await this.select(table, {
      select: 'id,name',
      [parent]: `eq.${item.id}`,
      order: 'order_index',
    });
    return { id: item.id, days: days as Created['days'] };
  }

  /** Ids of the catalog exercises that `days` use, by name. */
  private async exerciseIds(days: readonly NewDay[]): Promise<Map<string, string>> {
    const names = [...new Set(days.flatMap((day) => day.exercises.map(({ name }) => name)))];
    if (names.length === 0) return new Map();
    const rows = (await this.select('exercises', {
      select: 'id,name',
      created_by_user_id: 'is.null',
      name: `in.(${names.map((name) => `"${name}"`).join(',')})`,
    })) as { id: string; name: string }[];
    const ids = new Map(rows.map(({ id, name }) => [name, id]));
    const missing = names.filter((name) => !ids.has(name));
    if (missing.length > 0) throw new Error(`Not in the exercise catalog: ${missing.join(', ')}`);
    return ids;
  }
}
