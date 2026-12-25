import { env } from '#config/env';
import { platform } from '#core/platform/index';

export interface Credentials {
  email: string;
  password: string;
}

export const users = {
  /**
   * The registered test account of the platform under test. Each platform has its own, so an
   * Android and an iOS run can overlap; two runs on one platform cannot, because the tests
   * reset the account's data. Both accounts have the same password.
   */
  get registered(): Credentials {
    return {
      email: env.required(platform().accountVariable),
      password: env.required('E2E_USER_PASSWORD'),
    };
  },
};

/** Satisfies the sign-up password rules (see `#data/passwords`). Not a secret: it only ever fills a form that is rejected. */
export const signUpPassword = 'Torqix-e2e-1!';
