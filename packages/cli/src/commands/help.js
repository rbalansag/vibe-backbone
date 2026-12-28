import { parseArgs } from 'node:util';
import { wantsJson, printResult } from '../lib/output.js';
import { makeResult } from '../lib/result.js';

export async function help(argv = []) {
  let values = {};
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } }, allowPositionals: true })); } catch {}
  const json = wantsJson(argv);
  const text = `VibeBackbone — simple help

Do it now (vibe-coder path):
  vb start        Check and fix your project automatically
  vb run          Run your project
  vb fix          Fix safe project issues
  vb adopt        Add VibeBackbone to an existing project
  vb save         Save your work to GitHub

More commands:
  vb new my-app   Make a new project
  vb check        Check guardrails
  vb doctor       Full health check
  vb status --json  Machine-readable status
  vb map "..."    Find where code lives (for AI/agents)
  vb index        Build project lookup index
  vb skills sync  Install project skills
  vb quality      Run quick quality/security checks
  vb build        Build for production
  vb stacks       See available stacks and options
  vb deploy       Show how to put your project online

What to do:
1. New idea: vb new my-app
2. Existing project: cd my-project && vb adopt
3. Check/fix: vb start
4. Run: vb run
5. Save: vb save

Learn more (optional): docs/STACKS.md and docs/RECIPES.md`;
  if (json) {
    printResult({ json: true, data: makeResult({ command: 'help', state: 'ready', summary: 'Help shown.', next: [{ label: 'Start', command: 'vb start' }], learn: [{ title: 'Stacks', command: 'vb stacks' }] }) });
    return;
  }
  console.log(text);
}
