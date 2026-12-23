import { env } from '#config/env';
import type { Credentials } from '#data/users';

/**
 * A fresh Supabase refresh token for the account (password grant), for the app's e2e session link.
 * The token is single-use: the app rotates it as soon as it opens the link, so ask for a new one per
 * sign-in. Errors carry only the status: the response body and the request can hold credentials.
 */
export async function refreshTokenFor({ email, password }: Credentials): Promise<string> {
  const url = new URL('/auth/v1/token?grant_type=password', env.required('E2E_SUPABASE_URL'));
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: env.required('E2E_SUPABASE_ANON_KEY'),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Supabase sign-in failed: HTTP ${response.status}`);
  const { refresh_token: token } = (await response.json()) as { refresh_token?: string };
  if (!token) throw new Error('Supabase sign-in returned no refresh token.');
  return token;
}
