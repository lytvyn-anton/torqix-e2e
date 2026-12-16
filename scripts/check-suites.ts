// Fails when the `suite` choices of the E2E workflow (minus "all") and the `suites` of test/config/suites.ts differ.
import { readFile } from 'node:fs/promises';
import { parse } from 'yaml';
import { suites } from '#config/suites';

const workflowFile = '.github/workflows/e2e.yml';
const configFile = 'test/config/suites.ts';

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

const inConfig = new Set(Object.keys(suites));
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
