// Downloads the encrypted report of a CI run, decrypts it and opens the Allure report.
//
//   npm run report:open -- <run-id>
//
// Needs `gh` (signed in) and `age`, and the private key matching DEBUG_ARTIFACTS_AGE_RECIPIENT at
// ~/.config/age/torqix-e2e.key (or the path in AGE_IDENTITY). Files go to a fresh folder under the
// system temp directory, never into the repository.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const runId = process.argv[2];
if (!runId || !/^\d+$/.test(runId)) {
  console.error('Usage: npm run report:open -- <run-id>   (the number in the Actions run URL)');
  process.exit(1);
}
const identity = process.env.AGE_IDENTITY ?? join(homedir(), '.config/age/torqix-e2e.key');
if (!existsSync(identity)) {
  console.error(`No age key at ${identity}. Set AGE_IDENTITY to the key's path.`);
  process.exit(1);
}

const dir = await mkdtemp(join(tmpdir(), `torqix-e2e-${runId}-`));
const run = (command: string, args: string[]) =>
  execFileSync(command, args, { cwd: dir, stdio: 'inherit' });

run('gh', [
  'run',
  'download',
  runId,
  '--repo',
  'lytvyn-anton/torqix-e2e',
  '--name',
  'e2e-report-encrypted',
  '--dir',
  dir,
]);
run('age', ['--decrypt', '--identity', identity, '--output', 'report.tar.gz', 'report.tar.gz.age']);
run('tar', ['xzf', 'report.tar.gz']);

const report = join(dir, 'logs/allure-report/index.html');
if (!existsSync(report)) {
  console.error(
    `The artifact has no Allure report (the run may have stopped early). Raw logs: ${join(dir, 'logs')}`,
  );
  process.exit(1);
}
console.log(`Report: ${report}\nLogs:   ${join(dir, 'logs')}`);
const opener =
  process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
execFileSync(opener, [report]);
