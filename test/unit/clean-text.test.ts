import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCleaner } from '#core/clean-text';

const clean = createCleaner({
  E2E_IOS_USER_EMAIL: 'some.one+ios@example.com',
  E2E_USER_PASSWORD: 'p@ss word&1',
  E2E_SUPABASE_URL: 'https://backend.example.org',
  E2E_SUPABASE_ANON_KEY: 'sb_publishable_abcdef',
  HOME: '/Users/runner',
});

const cases: [name: string, text: string, expected: string][] = [
  ['a secret from the environment', 'typed p@ss word&1 there', 'typed [secret] there'],
  ['a URL-encoded secret', 'x?p=p%40ss%20word%261', 'x?p=[secret]'],
  ['a key', 'apikey sb_publishable_abcdef', 'apikey [secret]'],
  ['the configured backend', 'GET https://backend.example.org/auth', 'GET [secret]/auth'],
  ['any Supabase address', 'GET https://abcd1234.supabase.co/auth', 'GET [supabase]/auth'],
  ['a bare Supabase host', 'ENOTFOUND abcd1234.supabase.co', 'ENOTFOUND [supabase]'],
  ['another e-mail address', 'Signed in as a.b@test.io.', 'Signed in as [email].'],
  ['a URL-encoded e-mail address', 'user=a.b%2Bc%40test.io&x=1', 'user=[email]&x=1'],
  ['a JWT', 'Bearer eyJhbGciOi.eyJzdWIi.c2ln-_x rest', 'Bearer [jwt] rest'],
  [
    'the token of the session link',
    'open torqix-preview://e2e/session?token=v1.abc-DEF now',
    'open torqix-preview://e2e/session?token=[secret] now',
  ],
  ['a refresh token parameter', 'a?x=1&refresh_token=abc&y=2', 'a?x=1&refresh_token=[secret]&y=2'],
  ['quoted text', 'Expected "72" but got \'73\'', 'Expected "…" but got \'…\''],
  ['a secret split by colours', 'got p@ss\u001b[31m word&1\u001b[39m', 'got [secret]'],
];
for (const [name, text, expected] of cases) {
  void test(`removes ${name}`, () => {
    assert.equal(clean(text), expected);
  });
}

const untouched: [name: string, text: string][] = [
  ['apostrophes', "can't open, it isn't there"],
  ['quoted locators', 'element ("~profile-screen") still not displayed'],
  ['UiSelector locators', 'android=new UiSelector().resourceId("sign-in") is not displayed'],
  ['the title of a failed test', '[0-1] Error in "Profile.Fill and save profile (Qase ID: 12)"'],
  ['variables that are not secret', 'at /Users/runner/work/test.ts:12:3'],
];
for (const [name, text] of untouched) {
  void test(`keeps ${name}`, () => {
    assert.equal(clean(text), text);
  });
}
