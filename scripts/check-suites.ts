// Fails when the `suite` choices of the E2E workflow (minus "all") and the `suites` of wdio.conf.ts differ.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';

const workflowFile = '.github/workflows/e2e.yml';
const configFile = 'wdio.conf.ts';

// wdio.conf.ts builds its capabilities while it is loaded. Suites do not depend on the platform, so
// load it as Android: that only checks that APP_PATH exists (any file will do, nothing is opened).
// As iOS it would read the build's Info.plist, and the E2E job sets PLATFORM=ios before the build
// is downloaded.
process.env.PLATFORM = 'android';
process.env.APP_PATH = process.execPath;

const workflow = parse(await readFile(workflowFile, 'utf8')) as {
  on?: {
    workflow_dispatch?: {
      inputs?: { suite?: { type?: string; default?: string; options?: string[] } };
    };
  };
};
const input = workflow.on?.workflow_dispatch?.inputs?.suite;
if (input?.type !== 'choice' || !Array.isArray(input.options)) {
  console.error(
    `${workflowFile}: workflow_dispatch needs a "suite" input of type choice with options.`,
  );
  process.exit(1);
}
if (input.default !== 'all' || !input.options.includes('all')) {
  console.error(`${workflowFile}: the "suite" input must offer "all" and default to it.`);
  process.exit(1);
}

const { config } = (await import(pathToFileURL(resolve(configFile)).href)) as {
  config: WebdriverIO.Config;
};
const inConfig = new Set(Object.keys(config.suites ?? {}));
const inWorkflow = new Set(input.options.filter((option) => option !== 'all'));

const missingInWorkflow = [...inConfig].filter((name) => !inWorkflow.has(name));
const missingInConfig = [...inWorkflow].filter((name) => !inConfig.has(name));
if (missingInWorkflow.length || missingInConfig.length) {
  console.error('Suite names differ between the workflow and the config.');
  if (missingInWorkflow.length)
    console.error(`  in ${configFile} but not in ${workflowFile}: ${missingInWorkflow.join(', ')}`);
  if (missingInConfig.length)
    console.error(`  in ${workflowFile} but not in ${configFile}: ${missingInConfig.join(', ')}`);
  process.exit(1);
}
console.log(`Suites match: ${[...inConfig].join(', ')}`);
