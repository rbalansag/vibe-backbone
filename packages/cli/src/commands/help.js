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
  vb doctor --install-tools  Install missing tools (opt-in)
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
  vb stacks --advanced  Advanced/systems track (build-your-own-x)

What to do:
1. New idea: vb new my-app
2. Existing project: cd my-project && vb adopt
3. Check/fix: vb start
4. Run: vb run
5. Save: vb save

Learn more (optional): docs/STACKS.md and docs/RECIPES.md`;
  if (json) {
    printResult({ json: true, data: makeResult({
      command: 'help',
      state: 'ready',
      summary: 'Help shown.',
      next: [{ label: 'Start', command: 'vb start' }, { label: 'Adopt existing project', command: 'vb adopt' }],
      learn: [{ title: 'Stacks', command: 'vb stacks' }, { title: 'Agent command cards', doc: 'docs/AGENT_COMMANDS.md' }],
      commands: [
        { cmd: 'vb start --json', purpose: 'detect and auto-fix safe issues' },
        { cmd: 'vb adopt --json', purpose: 'add VibeBackbone to existing project' },
        { cmd: 'vb fix --json', purpose: 'apply safe fixes' },
        { cmd: 'vb run --once --json', purpose: 'check run command / run app' },
        { cmd: 'vb map "<question>" --json', purpose: 'find relevant files fast' },
        { cmd: 'vb status --json', purpose: 'read project state' },
        { cmd: 'vb quality --json', purpose: 'run quality gates' },
        { cmd: 'vb build --json', purpose: 'build for production' },
        { cmd: 'vb stop --json', purpose: 'stop background workers' },
      ],
    }) });
    return;
  }
  console.log(text);
}
