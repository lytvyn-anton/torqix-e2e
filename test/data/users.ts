import { env } from '#config/env';

export interface Credentials {
  email: string;
  password: string;
}

export const users = {
  /**
   * The registered test account, the same on both platforms. Runs must therefore not overlap: the
   * Profile tests overwrite its stored profile (CI runs one at a time). A per-platform account,
   * if one is added, is chosen here by `env.platform`.
   */
  get registered(): Credentials {
    return { email: env.required('E2E_USER_EMAIL'), password: env.required('E2E_USER_PASSWORD') };
  },
};

/** Satisfies the sign-up password rules (see `#data/passwords`). Not a secret: it only ever fills a form that is rejected. */
export const signUpPassword = 'Torqix-e2e-1!';
