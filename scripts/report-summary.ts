// Turns Allure results into the public part of the CI report: a Markdown job summary and the
// counts for the commit status.
//
//   node scripts/report-summary.ts [results-dir]    (default logs/allure-results)
//
// Also reads spec-files.ndjson next to the results dir (written by test/core/spec-files.ts), to show
// spec files that failed outside their tests and tests that did not run: Allure has no result for a
// test that never started. And crashes.ndjson (test/core/crashes.ts): attempts in which the app crashed.
//
// Writes Markdown to $GITHUB_STEP_SUMMARY (stdout when unset) and passed/failed/flaky/skipped/total
// and broken_files/not_run/crashes to $GITHUB_OUTPUT when set.
//
// This repository and its job summaries are public. Only test names, suite names, counts, timings
// and the first line of each failure message leave this script, and that line is cleaned:
// secret values from the environment, e-mail addresses and quoted values (typed text) are removed.
// Screenshots, recordings and full errors stay in the encrypted Allure report.
import { appendFile, readFile, readdir } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { readCrashes, type Crash } from '#core/crashes';

type Status = 'passed' | 'failed' | 'broken' | 'skipped' | 'unknown';

interface AllureResult {
  name: string;
  fullName?: string;
  historyId?: string;
  status?: Status;
  statusDetails?: { message?: string };
  start?: number;
  stop?: number;
  labels?: { name: string; value: string }[];
}

/** One test with all of its attempts, oldest first. */
interface Test {
  path: string[];
  name: string;
  qaseIds: string[];
  attempts: AllureResult[];
  final: AllureResult;
  outcome: 'passed' | 'failed' | 'flaky' | 'skipped';
  duration: number;
}

/** A spec file that failed although none of its tests did. */
interface BrokenFile {
  name: string;
  error?: string;
  /** Tests of the file that did leave a result. */
  finished: number;
}

interface SpecFile {
  cid: string;
  exitCode?: number;
  specs?: string[];
  planned?: string[];
  error?: string;
}

const resultsDir = process.argv[2] ?? 'logs/allure-results';
const qaseCaseUrl = 'https://app.qase.io/case/TQX-';
const qaseIdsPattern = /\s*\(Qase ID: ([\d,]+)\)$/;

// ---------- reading ----------

async function readResults(dir: string): Promise<AllureResult[]> {
  let files: string[];
  try {
    files = (await readdir(dir)).filter((file) => file.endsWith('-result.json'));
  } catch {
    return [];
  }
  return Promise.all(
    files.map(async (file) => JSON.parse(await readFile(join(dir, file), 'utf8')) as AllureResult),
  );
}

async function readSpecFiles(dir: string): Promise<SpecFile[]> {
  const text = await readFile(join(dirname(dir), 'spec-files.ndjson'), 'utf8').catch(() => '');
  const files = new Map<string, SpecFile>();
  for (const line of text.split('\n').filter(Boolean)) {
    const entry = JSON.parse(line) as SpecFile;
    files.set(entry.cid, { ...files.get(entry.cid), ...entry });
  }
  return [...files.values()];
}

/** Tests that were to run but have no result: Mocha drops the rest of a suite after a failed hook. */
function findNotRun(files: SpecFile[], results: AllureResult[]): string[] {
  // `fullName` is `<spec file>#<suites and title joined with dots>`.
  const ran = new Set(
    results.map((r) => `${label(r, 'thread')} ${r.fullName?.replace(/^[^#]*#/, '')}`),
  );
  return files.flatMap(({ cid, planned = [] }) =>
    planned.filter((test) => !ran.has(`${cid} ${test}`)),
  );
}

function findBrokenFiles(files: SpecFile[], tests: Test[]): BrokenFile[] {
  return files.flatMap(({ cid, exitCode, specs = [], error }) => {
    // The Allure reporter puts the worker's cid in the `thread` label.
    const own = tests.filter((test) => label(test.final, 'thread') === cid);
    if (!exitCode || count(own, 'failed')) return [];
    return [{ name: specs.map((spec) => basename(spec)).join(', '), error, finished: own.length }];
  });
}

function label(result: AllureResult, name: string): string | undefined {
  return result.labels?.find((item) => item.name === name)?.value;
}

function toTests(results: AllureResult[]): Test[] {
  const byTest = new Map<string, AllureResult[]>();
  for (const result of results) {
    const key = result.historyId ?? result.fullName ?? result.name;
    byTest.set(key, [...(byTest.get(key) ?? []), result]);
  }
  return [...byTest.values()].map((attempts) => {
    attempts.sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
    const final = attempts.at(-1);
    if (!final) throw new Error('A test with no results');
    const status = final.status ?? 'unknown';
    const outcome =
      status === 'skipped'
        ? 'skipped'
        : status !== 'passed'
          ? 'failed'
          : attempts.length > 1
            ? 'flaky'
            : 'passed';
    const path = ['parentSuite', 'suite', 'subSuite']
      .map((name) => label(final, name))
      .filter((value): value is string => Boolean(value));
    return {
      path: path.length ? path : ['(no suite)'],
      name: final.name.replace(qaseIdsPattern, ''),
      qaseIds: final.name.match(qaseIdsPattern)?.[1]?.split(',') ?? [],
      attempts,
      final,
      outcome,
      duration: attempts.reduce((sum, a) => sum + Math.max(0, (a.stop ?? 0) - (a.start ?? 0)), 0),
    };
  });
}

// ---------- cleaning (everything below ends up public) ----------

const secretNamePattern = /TOKEN|PASSWORD|SECRET|EMAIL|KEY|RECIPIENT|CREDENTIAL/i;
const secretValues = Object.entries(process.env)
  .flatMap(([name, value]) => (secretNamePattern.test(name) && value?.trim() ? [value.trim()] : []))
  .filter((value) => value.length >= 4)
  .sort((a, b) => b.length - a.length);

// Locators may stay readable: they come from the test code, never from typed input.
const locatorPattern = /^(~|#|\/\/|id=|android=|-android|-ios|xpath)/;
// UiSelector locators nest quotes (`android=new UiSelector().resourceId("x")`): kept whole.
const uiSelectorPattern = /android=new UiSelector\(\)(\.\w+\((["'])[^"']*\2\))*/g;
// A quote opens a value only at a word boundary, so apostrophes in "can't" are left alone.
const quotedPattern = /(?<!\w)(["'`])([^"'`]*)\1(?!\w)/g;

function cleanText(text: string): string {
  let clean = text;
  for (const secret of secretValues) clean = clean.split(secret).join('[secret]');
  clean = clean.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]');
  const kept: string[] = [];
  // UiSelector locators are parked as \u0000<n>\u0000 while quoted values are masked.
  /* eslint-disable no-control-regex */
  clean = clean.replace(uiSelectorPattern, (locator) => `\u0000${kept.push(locator) - 1}\u0000`);
  clean = clean.replace(quotedPattern, (match, quote: string, value: string) =>
    locatorPattern.test(value) || /^\u0000\d+\u0000$/.test(value) ? match : `${quote}…${quote}`,
  );
  return clean.replace(/\u0000(\d+)\u0000/g, (_, index: string) => kept[Number(index)] ?? '');
  /* eslint-enable no-control-regex */
}

function publicMessage(message: string | undefined): string {
  const firstLine =
    (message ?? '')
      // ANSI colour codes from the matchers.
      // eslint-disable-next-line no-control-regex
      .replace(/\u001b\[[\d;]*m/g, '')
      .split('\n')
      .map((line) => line.trim())
      .find(Boolean) ?? 'No message';
  const clean = cleanText(firstLine);
  return clean.length > 200 ? `${clean.slice(0, 199)}…` : clean;
}

function html(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\|/g, '&#124;')
    .replace(/`/g, '&#96;');
}

// ---------- rendering ----------

function duration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${String(seconds % 60).padStart(2, '0')}s`;
}

function count(tests: Test[], outcome: Test['outcome']): number {
  return tests.filter((test) => test.outcome === outcome).length;
}

function qaseLinks({ qaseIds }: { qaseIds: string[] }): string {
  return qaseIds.map((id) => `<a href="${qaseCaseUrl}${id}">TQX-${id}</a>`).join(' ');
}

/** A 20-cell bar: green passed, yellow flaky, red failed, white skipped. */
function bar(tests: Test[]): string {
  const cells = 20;
  const parts: [string, number][] = [
    ['🟩', count(tests, 'passed')],
    ['🟨', count(tests, 'flaky')],
    ['🟥', count(tests, 'failed')],
    ['⬜', count(tests, 'skipped')],
  ];
  let used = 0;
  let out = '';
  parts.forEach(([cell, n], index) => {
    if (!n) return;
    const width =
      index === parts.length - 1
        ? cells - used
        : Math.max(1, Math.round((n / tests.length) * cells));
    const capped = Math.min(width, cells - used);
    out += cell.repeat(Math.max(0, capped));
    used += capped;
  });
  return out;
}

function renderCrashes(crashes: Crash[]): string[] {
  if (!crashes.length) return [];
  return [
    `### 💥 App crashed (${crashes.length})`,
    '',
    'The run is red because of this, even if the test passed on a retry.',
    '',
    ...crashes.flatMap(({ test, reason }) => {
      const qaseIds = test.match(qaseIdsPattern)?.[1]?.split(',') ?? [];
      const name = html(test.replace(qaseIdsPattern, ''));
      return [
        `**${name}** ${qaseLinks({ qaseIds })}`,
        '',
        `<pre>${html(publicMessage(reason))}</pre>`,
        '',
      ];
    }),
  ];
}

function renderBrokenFiles(files: BrokenFile[]): string[] {
  if (!files.length) return [];
  const lines = [`### 💥 Spec files that failed outside their tests (${files.length})`, ''];
  for (const { name, error, finished } of files) {
    const what = error
      ? 'no session, none of its tests ran'
      : finished
        ? `finished tests: ${finished}, none of them failed`
        : 'none of its tests ran';
    // A WebDriver error ends with the request's arguments: all capabilities, of no use here.
    const reason = error
      ? publicMessage(error.replace(/ when running "[\s\S]*$/, ''))
      : 'No error recorded. See the job log.';
    lines.push(`**${html(name)}** · ${what}`, '', `<pre>${html(reason)}</pre>`, '');
  }
  return lines;
}

function renderNotRun(notRun: string[]): string[] {
  if (!notRun.length) return [];
  return [
    `### 🚫 Did not run (${notRun.length})`,
    '',
    'An earlier failure stopped these tests before they started.',
    '',
    ...notRun.map((test) => {
      const qaseIds = test.match(qaseIdsPattern)?.[1]?.split(',') ?? [];
      return `- ${html(test.replace(qaseIdsPattern, ''))} ${qaseLinks({ qaseIds })}`;
    }),
    '',
  ];
}

function render(
  tests: Test[],
  results: AllureResult[],
  brokenFiles: BrokenFile[],
  notRun: string[],
  crashes: Crash[],
): string {
  const platform = process.env.PLATFORM ?? 'android';
  const suite = process.env.SUITE ?? 'all';
  const runId = process.env.GITHUB_RUN_ID;
  const lines: string[] = [];

  lines.push(`## 🧪 E2E results · ${html(platform)} · suite \`${html(suite)}\``, '');

  if (!tests.length) {
    lines.push(
      '> ⚠️ No test results: the run stopped before any test finished. See the job log.',
      '',
      ...renderCrashes(crashes),
      ...renderBrokenFiles(brokenFiles),
      ...renderNotRun(notRun),
    );
    return lines.join('\n');
  }

  const wall =
    Math.max(...results.map((r) => r.stop ?? 0)) -
    Math.min(...results.map((r) => r.start ?? Number.MAX_SAFE_INTEGER));
  const failed = count(tests, 'failed');
  const flaky = count(tests, 'flaky');

  lines.push(
    `${failed || brokenFiles.length || crashes.length ? '❌' : '✅'} **${tests.length} tests** &nbsp;·&nbsp; ✅ ${count(tests, 'passed')} passed` +
      ` &nbsp;·&nbsp; ❌ ${failed} failed &nbsp;·&nbsp; 🔁 ${flaky} flaky` +
      ` &nbsp;·&nbsp; ⏭️ ${count(tests, 'skipped')} skipped &nbsp;·&nbsp; 🚫 ${notRun.length} did not run` +
      ` &nbsp;·&nbsp; ⏱️ ${duration(wall)}`,
    '',
    bar(tests),
    '',
    ...renderCrashes(crashes),
    ...renderBrokenFiles(brokenFiles),
  );

  // Per top-level suite.
  const suites = new Map<string, Test[]>();
  for (const test of tests) {
    const [suite = '(no suite)'] = test.path;
    suites.set(suite, [...(suites.get(suite) ?? []), test]);
  }
  lines.push(
    '| Suite | | ✅ Passed | ❌ Failed | 🔁 Flaky | ⏭️ Skipped | ⏱️ Time |',
    '|---|:-:|-:|-:|-:|-:|-:|',
  );
  for (const [name, group] of [...suites].sort(([a], [b]) => a.localeCompare(b))) {
    const icon = count(group, 'failed') ? '❌' : count(group, 'flaky') ? '🔁' : '✅';
    const time = group.reduce((sum, test) => sum + test.duration, 0);
    lines.push(
      `| **${html(name)}** | ${icon} | ${count(group, 'passed')} | ${count(group, 'failed')} | ${count(group, 'flaky')}` +
        ` | ${count(group, 'skipped')} | ${duration(time)} |`,
    );
  }
  lines.push('');

  const where = (test: Test) => html(test.path.join(' › '));
  const failures = tests.filter((test) => test.outcome === 'failed');
  if (failures.length) {
    lines.push(`### ❌ Failed (${failures.length})`, '');
    for (const test of failures) {
      const tries = test.attempts.length > 1 ? ` · ${test.attempts.length} attempts` : '';
      lines.push(
        `<details><summary><b>${html(test.name)}</b> · ${where(test)}${tries} ${qaseLinks(test)}</summary>`,
        '',
        `<pre>${html(publicMessage(test.final.statusDetails?.message))}</pre>`,
        '</details>',
        '',
      );
    }
  }

  lines.push(...renderNotRun(notRun));

  const flakyTests = tests.filter((test) => test.outcome === 'flaky');
  if (flakyTests.length) {
    lines.push(`### 🔁 Flaky: passed on a retry (${flakyTests.length})`, '');
    for (const test of flakyTests) {
      const firstError = publicMessage(
        test.attempts.find((a) => a.status !== 'passed')?.statusDetails?.message,
      );
      lines.push(
        `<details><summary><b>${html(test.name)}</b> · ${where(test)} · ${test.attempts.length} attempts ${qaseLinks(test)}</summary>`,
        '',
        `<pre>${html(firstError)}</pre>`,
        '</details>',
        '',
      );
    }
  }

  // Every test, grouped by suite: the answer to "what ran" for a green run too.
  const icons: Record<Test['outcome'], string> = {
    passed: '✅',
    failed: '❌',
    flaky: '🔁',
    skipped: '⏭️',
  };
  lines.push(`<details><summary>📋 All tests (${tests.length})</summary>`, '');
  for (const [name, group] of [...suites].sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(
      `**${html(name)}**`,
      '',
      '| | Test | Qase | Time |',
      '|:-:|---|---|-:|',
      ...group.map(
        (test) =>
          `| ${icons[test.outcome]} | ${html(test.name)} | ${qaseLinks(test)} | ${duration(test.duration)} |`,
      ),
      '',
    );
  }
  lines.push('</details>', '');

  const slowest = [...tests].sort((a, b) => b.duration - a.duration).slice(0, 5);
  lines.push(
    '<details><summary>⏱️ Slowest tests</summary>',
    '',
    '| Test | Suite | Time |',
    '|---|---|-:|',
  );
  for (const test of slowest)
    lines.push(`| ${html(test.name)} | ${where(test)} | ${duration(test.duration)} |`);
  lines.push('', '</details>', '');

  const open = runId ? `npm run report:open -- ${runId}` : 'npm run report:open -- <run-id>';
  lines.push(
    `> 🔐 Steps, screenshots and screen recordings are in the encrypted artifact \`e2e-report-encrypted\`. Open it with \`${open}\`.`,
    '',
  );
  return lines.join('\n');
}

// ---------- main ----------

const results = await readResults(resultsDir);
const tests = toTests(results);
const specFiles = await readSpecFiles(resultsDir);
const brokenFiles = findBrokenFiles(specFiles, tests);
const notRun = findNotRun(specFiles, results);
const crashes = readCrashes(join(dirname(resultsDir), 'crashes.ndjson'));
const markdown = render(tests, results, brokenFiles, notRun, crashes);

if (process.env.GITHUB_STEP_SUMMARY)
  await appendFile(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
else console.log(markdown);

if (process.env.GITHUB_OUTPUT && (tests.length || brokenFiles.length)) {
  const outputs = {
    total: tests.length,
    passed: count(tests, 'passed') + count(tests, 'flaky'),
    failed: count(tests, 'failed'),
    flaky: count(tests, 'flaky'),
    skipped: count(tests, 'skipped'),
    broken_files: brokenFiles.length,
    not_run: notRun.length,
    crashes: crashes.length,
  };
  await appendFile(
    process.env.GITHUB_OUTPUT,
    Object.entries(outputs)
      .map(([name, value]) => `${name}=${value}\n`)
      .join(''),
  );
}
