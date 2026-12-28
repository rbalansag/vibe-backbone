import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { wantsJson } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';
import { applySafeFixes } from '../lib/autofix.js';

export async function fix(argv) {
  let values;
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, 'install-tools': { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })); }
  catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log('Usage: vibe-backbone fix [--dry-run] [--json]\n\nApply safe fixes (env bootstrap, guardrails, skills, index).'); return; }
  const cwd = process.cwd();
  const json = wantsJson(argv);
  const out = await applySafeFixes(cwd, { dryRun: !!values['dry-run'], installTools: !!values['install-tools'] });
  const result = makeResult({
    ok: out.state !== 'blocked',
    command: 'fix',
    state: out.state,
    summary: out.state === 'blocked' ? 'Could not auto-fix this project.' : `Safe fixes ${values['dry-run'] ? 'planned' : 'applied'}.`,
    issues: out.issues,
    actions: out.actions,
    next: out.state === 'blocked'
      ? [{ label: 'Adopt this project', command: 'vb adopt' }]
      : [{ label: 'Run project', command: 'vb run' }],
    learn: [{ title: 'Simple help', command: 'vb help' }],
  });
  const lines = [result.summary];
  for (const a of out.actions) lines.push(`- ${a.status}: ${a.detail}`);
  for (const i of out.issues) lines.push(`- issue: ${i.message}`);
  const text = lines.join('\n');
  if (json) await emitResult({ cwd, json: true, command: 'fix', result });
  else { const { printResult } = await import('../lib/output.js'); printResult({ json: false, data: result, text }); }
  if (out.state === 'blocked') process.exitCode = 1;
}
