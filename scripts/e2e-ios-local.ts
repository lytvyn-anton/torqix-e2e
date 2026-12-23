/**
 * Runs the suite on an iOS simulator against the newest successful iOS build of the app, then
 * removes the download and shuts down the simulator if this run booted it.
 *
 *   npm run e2e:ios:local                     every spec
 *   npm run e2e:ios:local -- --suite census   arguments go to `wdio run`
 *
 * Needs `gh` signed in with access to the app repo, and the test account in `.env`.
 * E2E_SUPABASE_URL and E2E_SUPABASE_ANON_KEY default to the values in the app checkout's `.env`
 * (`../torqix`, or APP_CHECKOUT).
 */
import 'dotenv/config';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseEnv } from 'node:util';

const run = (command: string, args: string[]) => execFileSync(command, args, { encoding: 'utf8' });

// The app repo is named in one place: the E2E workflow.
const repo = readFileSync('.github/workflows/e2e.yml', 'utf8').match(/^\s*APP_REPO:\s*(\S+)/m)?.[1];
if (!repo) throw new Error('APP_REPO not found in .github/workflows/e2e.yml.');

interface Device {
  udid: string;
  name: string;
  state: string;
}

/** IOS_DEVICE_NAME if set, else a booted iPhone, else the first available one. */
function simulator(): Device {
  const { devices } = JSON.parse(
    run('xcrun', ['simctl', 'list', 'devices', 'available', '--json']),
  ) as { devices: Record<string, Device[]> };
  const iphones = Object.entries(devices)
    .filter(([runtime]) => runtime.includes('.iOS-'))
    .sort(([a], [b]) => b.localeCompare(a, 'en', { numeric: true }))
    .flatMap(([, list]) => list);
  const wanted = process.env.IOS_DEVICE_NAME;
  const device = wanted
    ? iphones.find(({ name }) => name === wanted)
    : (iphones.find(({ state }) => state === 'Booted') ??
      iphones.find(({ name }) => name.startsWith('iPhone')));
  if (!device) throw new Error(`No available simulator${wanted ? ` named ${wanted}` : ''}.`);
  return device;
}

function supabaseFromApp(): void {
  if (process.env.E2E_SUPABASE_URL && process.env.E2E_SUPABASE_ANON_KEY) return;
  const file = resolve(process.env.APP_CHECKOUT ?? '../torqix', '.env');
  const app = parseEnv(readFileSync(file, 'utf8'));
  process.env.E2E_SUPABASE_URL ||= app.EXPO_PUBLIC_SUPABASE_URL;
  process.env.E2E_SUPABASE_ANON_KEY ||= app.EXPO_PUBLIC_SUPABASE_ANON_KEY;
}

supabaseFromApp();
const device = simulator();
const [build] = JSON.parse(
  run('gh', [
    ...['run', 'list', '--repo', repo, '--workflow', 'build-ios.yml'],
    ...['--status', 'success', '--limit', '1', '--json', 'databaseId,headSha'],
  ]),
) as { databaseId: number; headSha: string }[];
if (!build) throw new Error(`No successful iOS build in ${repo}.`);

const dir = mkdtempSync(join(tmpdir(), 'torqix-ios-'));
let status: number;
try {
  console.log(`App build ${build.headSha.slice(0, 7)} on ${device.name}`);
  run('gh', [
    ...['run', 'download', String(build.databaseId), '--repo', repo],
    ...['--pattern', 'torqix-ios-preview-*', '--dir', dir],
  ]);
  const zip = readdirSync(dir, { recursive: true, encoding: 'utf8' }).find((path) =>
    path.endsWith('.zip'),
  );
  if (!zip) throw new Error('The build artifact holds no .zip.');
  run('unzip', ['-q', join(dir, zip), '-d', join(dir, 'app')]);
  const app = readdirSync(join(dir, 'app')).find((name) => name.endsWith('.app'));
  if (!app) throw new Error('The build zip holds no .app.');

  // A session from another Supabase project would fail every test that signs in through the link.
  const bundle = readFileSync(join(dir, 'app', app, 'main.jsbundle'));
  const url = process.env.E2E_SUPABASE_URL;
  if (!url || !bundle.includes(url)) {
    throw new Error('E2E_SUPABASE_URL is not the Supabase project this build talks to.');
  }

  status =
    spawnSync('npx', ['wdio', 'run', 'wdio.conf.ts', ...process.argv.slice(2)], {
      stdio: 'inherit',
      env: {
        ...process.env,
        PLATFORM: 'ios',
        APP_PATH: join(dir, 'app', app),
        IOS_DEVICE_NAME: device.name,
        QASE_MODE: process.env.QASE_MODE ?? 'off',
      },
    }).status ?? 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
  // `shutdown` fails when the run never booted it, which is fine.
  if (device.state !== 'Booted') spawnSync('xcrun', ['simctl', 'shutdown', device.udid]);
}
process.exitCode = status;
