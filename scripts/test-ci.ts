// Runs the suite with its output cleaned line by line, for CI: the log of a public repository is
// public, and the WebdriverIO launcher prints the full message and stack of a failed test.
//
//   node scripts/test-ci.ts [arguments of `wdio run`]
//
// Exits with the exit code of the run. The uncleaned details are in logs/ (encrypted artifact).
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import type { Readable } from 'node:stream';
import { createCleaner } from '#core/clean-text';

const clean = createCleaner();
const child = spawn('npx', ['wdio', 'run', 'wdio.conf.ts', ...process.argv.slice(2)], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

function forward(from: Readable, to: NodeJS.WriteStream): void {
  createInterface({ input: from }).on('line', (line) => to.write(`${clean(line)}\n`));
}
forward(child.stdout, process.stdout);
forward(child.stderr, process.stderr);
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => child.kill(signal));

// `close` comes after the last output, unlike `exit`. No code means a signal ended the run.
const [code] = (await once(child, 'close')) as [number | null];
process.exitCode = code ?? 1;
