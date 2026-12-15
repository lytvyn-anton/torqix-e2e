import { env } from '#config/env';

export interface Credentials {
  email: string;
  password: string;
}

export const users = {
  /**
   * The registered test account of the platform under test. Each platform has its own, so an
   * Android and an iOS run can overlap; two runs on one platform cannot, because the Profile tests
   * overwrite the account's stored profile. Both accounts have the same password.
   */
  get registered(): Credentials {
    return {
      email: env.required(env.platform === 'ios' ? 'E2E_IOS_USER_EMAIL' : 'E2E_ANDROID_USER_EMAIL'),
      password: env.required('E2E_USER_PASSWORD'),
    };
  },
};

/** Satisfies the sign-up password rules (see `#data/passwords`). Not a secret: it only ever fills a form that is rejected. */
export const signUpPassword = 'Torqix-e2e-1!';
