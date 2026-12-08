import { env } from '../config/env';

export interface Credentials {
  email: string;
  password: string;
}

export const users = {
  get registered(): Credentials {
    return { email: env.required('E2E_USER_EMAIL'), password: env.required('E2E_USER_PASSWORD') };
  },
};
