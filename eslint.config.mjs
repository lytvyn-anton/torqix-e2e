// ESLint (flat config). Typed rules catch what `tsc` cannot: a missing `await` before `expect()`,
// `tap()` or a wait makes a test that is always green. Formatting is Prettier's job, not ESLint's.
//
// typescript-eslint needs the TypeScript compiler API, which TypeScript 7 does not ship yet. So
// `typescript` in package.json is the TypeScript 6 API package (@typescript/typescript6) and only
// lint loads it; `tsc` (typecheck) is TypeScript 7 from `@typescript/native`.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import mocha from 'eslint-plugin-mocha';
import wdio from 'eslint-plugin-wdio';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const relativeDynamicImport = {
  selector: 'ImportExpression > Literal[value=/^\\.{1,2}\\//]',
  message: 'Use a #alias from package.json "imports" instead of a relative path.',
};

export default tseslint.config(
  { ignores: ['node_modules/', 'logs/'] },

  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // Already in strictTypeChecked; named here because they are the reason this config exists.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      // Numbers and booleans in messages and selectors are fine.
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true, allowBoolean: true },
      ],
      // `_name` marks a deliberately unused parameter; a rest sibling drops a key on purpose.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      // Every import goes through a `#alias` (package.json "imports"), never a relative path.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^\\.{1,2}/',
              message: 'Use a #alias from package.json "imports" instead of a relative path.',
            },
          ],
        },
      ],
      'no-restricted-syntax': ['error', relativeDynamicImport],
    },
  },

  // What differs between Android and iOS lives in one place.
  {
    files: ['wdio.conf.ts', 'test/**/*.ts'],
    ignores: ['test/core/platform/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        relativeDynamicImport,
        {
          selector:
            'MemberExpression[object.name=/^(driver|browser)$/][property.name=/^is(IOS|Android)$/]',
          message: 'Put the platform difference behind platform() in test/core/platform.',
        },
        {
          // Naming the platform (in a title) is fine, deciding by it is not.
          selector:
            'BinaryExpression > MemberExpression[object.name="env"][property.name="platform"]',
          message: 'Put the platform difference behind platform() in test/core/platform.',
        },
      ],
    },
  },

  // Plain JS config files are not in tsconfig: no type information there.
  { files: ['**/*.mjs'], ...tseslint.configs.disableTypeChecked },

  {
    files: ['test/**/*.ts'],
    ...wdio.configs['flat/recommended'],
    rules: {
      ...wdio.configs['flat/recommended'].rules,
      // no-floating-promises does not flag an unawaited `expect(element).toBeDisplayed()`; this does.
      'wdio/await-expect': 'error',
      // Covered, with type information, by @typescript-eslint/no-floating-promises.
      'wdio/no-floating-promise': 'off',
    },
  },
  // Not WebdriverIO: `node --test` with node:assert.
  { files: ['test/unit/**/*.ts'], rules: { 'wdio/await-expect': 'off' } },
  {
    files: ['test/specs/**/*.ts'],
    ...mocha.configs.recommended,
    rules: {
      ...mocha.configs.recommended.rules,
      // `.only` never reaches main; `.skip` is allowed but visible.
      'mocha/no-exclusive-tests': 'error',
      'mocha/no-pending-tests': 'warn',
      // WebdriverIO specs use arrow callbacks and never `this` from Mocha.
      'mocha/no-mocha-arrows': 'off',
    },
  },

  prettier,
);
