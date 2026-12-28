import { parseArgs } from 'node:util';
import { loadConfig } from '../lib/config.js';
import { loadRulesPackage, syncRules } from '../lib/rules.js';
import { CliError } from '../lib/errors.js';
import { wantsJson, printResult } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';

export async function sync(argv) {
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: { force: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
    }));
  } catch (e) { throw new CliError(e.message); }
  if (values.help) {
    console.log('Usage: vibe-backbone sync [--force] [--dry-run] [--json]\n\n  --force    overwrite VIBEBACKBONE.md if you edited it locally\n  --dry-run  show what would change');
    return;
  }
  const json = wantsJson(argv);
  const cwd = process.cwd();
  const config = await loadConfig(cwd);
  const pkg = await loadRulesPackage(cwd);
  const r = await syncRules({ cwd, config, pkg, force: values.force, dryRun: values['dry-run'] });
  const result = makeResult({
    command: 'sync',
    state: 'ready',
    summary: r.skipped.length ? `Guardrails synced with ${r.skipped.length} skipped local change(s).` : 'Guardrails synced.',
    actions: [
      ...r.added.map((f) => ({ id: 'add', status: 'applied', detail: f })),
      ...r.updated.map((f) => ({ id: 'update', status: 'applied', detail: f })),
      ...r.forced.map((f) => ({ id: 'force', status: 'applied', detail: f })),
      ...r.skipped.map((f) => ({ id: 'skip', status: 'skipped', detail: f })),
    ],
    next: [{ label: 'Check project', command: 'vb check' }],
    learn: [{ title: 'What guardrails do', command: 'vb help' }],
    ...r,
  });

  if (json) { await emitResult({ cwd, json: true, command: 'sync', result }); return; }
  const prefix = values['dry-run'] ? '[dry-run] ' : '';
  const list = (label, items) => items.length && console.log(`${prefix}${label}: ${items.join(', ')}`);
  list('added', r.added); list('updated', r.updated); list('overwritten (--force)', r.forced);
  list('skipped (local changes; use --force to replace)', r.skipped);
  console.log(r.unchanged.length && !r.added.length && !r.updated.length ? `${prefix}VIBEBACKBONE.md is up to date.` : `${prefix}VIBEBACKBONE.md synced.`);
  console.log('Next step: vb check');
}
