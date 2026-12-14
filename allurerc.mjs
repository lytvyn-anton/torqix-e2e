// Allure 3 report (`npm run report`, and the CI step that builds the encrypted report artifact).
// The report holds screenshots and screen recordings: never publish it or upload it unencrypted.
import { defineConfig } from 'allure';

// Shown on the report's overview. Only non-secret run facts; unset ones are left out.
const variables = Object.fromEntries(
  Object.entries({
    Platform: process.env.PLATFORM ?? 'android',
    Suite: process.env.SUITE ?? 'all',
    'torqix commit': process.env.TORQIX_SHA,
    'torqix run': process.env.TORQIX_RUN_ID,
    'E2E run': process.env.GITHUB_RUN_ID,
  }).filter(([, value]) => value),
);

export default defineConfig({
  name: 'Torqix E2E',
  output: './logs/allure-report',
  variables,
  plugins: {
    awesome: {
      options: {
        reportName: 'Torqix E2E',
        // One self-contained index.html: opens from disk, no server needed after decrypting.
        singleFile: true,
        theme: 'auto',
        reportLanguage: 'en',
        groupBy: ['parentSuite', 'suite', 'subSuite'],
      },
    },
  },
});
