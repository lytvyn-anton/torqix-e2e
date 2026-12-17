// Fails when test/core/test-ids.ts differs from the test-ids.json that a torqix build ships.
//
//   node scripts/check-test-ids.ts <test-ids.json>
//
// The app's exporter turns every factory into a template, one numbered placeholder per argument
// (`program-card-{0}-open`). The same is done here to our registry, so both sides compare as flat
// "path -> testID" maps. The file is a contract, not application source.
import { readFile } from 'node:fs/promises';
import { testIds } from '#core/test-ids';

type Flat = Map<string, string>;

// The app's helpers also publish a `base` prefix next to `root`, `error` and so on, for composing
// further testIDs. It names no element, so it is not part of the registry kept here.
const isPrefixOnly = (path: string) => path.split('.').at(-1) === 'base';

function flatten(node: unknown, path: string, into: Flat): Flat {
  if (typeof node === 'function') {
    // Mirrors the exporter: a placeholder for each plain argument.
    const arity = node.length;
    const factory = node as (...args: string[]) => unknown;
    return flatten(factory(...Array.from({ length: arity }, (_, i) => `{${i}}`)), path, into);
  }
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      flatten(value, path ? `${path}.${key}` : key, into);
    }
  } else if (!isPrefixOnly(path)) {
    into.set(path, String(node));
  }
  return into;
}

const file = process.argv[2];
if (!file) {
  console.error('usage: node scripts/check-test-ids.ts <test-ids.json>');
  process.exit(1);
}

const app = flatten(JSON.parse(await readFile(file, 'utf8')), '', new Map());
const ours = flatten(testIds, '', new Map());

const onlyInApp = [...app.keys()].filter((path) => !ours.has(path));
const onlyHere = [...ours.keys()].filter((path) => !app.has(path));
const changed = [...app.keys()].filter(
  (path) => ours.has(path) && ours.get(path) !== app.get(path),
);

// A testID that the app removed or renamed breaks tests, so it fails the check. One the app only
// added breaks nothing: it is reported, and the registry catches up when a test needs it.
const issues = [...onlyHere, ...changed];
if (!onlyInApp.length && !issues.length) {
  console.log(`testIDs match the build (${app.size} entries).`);
}
if (onlyInApp.length) {
  const notice = process.env.GITHUB_ACTIONS ? '::warning::' : '';
  console.log(
    `${notice}The build has ${onlyInApp.length} testIDs that test/core/test-ids.ts lacks (not an error):`,
  );
  for (const path of onlyInApp) console.log(`  + ${path} = ${app.get(path)}`);
}
if (issues.length) {
  console.error('test/core/test-ids.ts uses testIDs that the build does not have, or renamed.');
  for (const path of onlyHere) console.error(`  - ${path} = ${ours.get(path)}  (not in the app)`);
  for (const path of changed) {
    console.error(`  ~ ${path}: app "${app.get(path)}", here "${ours.get(path)}"`);
  }
  console.error('Update test/core/test-ids.ts to match; the app is the source of truth.');
  process.exit(1);
}
