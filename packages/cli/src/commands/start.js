import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { wantsJson } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';
import { detectProject, applySafeFixes } from '../lib/autofix.js';

export async function start(argv) {
  let values;
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, 'install-tools': { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })); }
  catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log('Usage: vibe-backbone start [--dry-run] [--json]\n\nCheck your project and apply safe fixes automatically.'); return; }
  const cwd = process.cwd();
  const json = wantsJson(argv);
  const detected = await detectProject(cwd);

  if (detected.kind === 'empty') {
    const result = makeResult({ ok: false, command: 'start', state: 'blocked', summary: 'This folder has no project yet.', issues: [{ code: 'NO_PROJECT', message: 'No project found in this folder.', safeFix: false }], next: [{ label: 'Create a new project', command: 'vb new my-app' }], learn: [{ title: 'Simple help', command: 'vb help' }] });
    const text = result.summary;
    if (json) await emitResult({ cwd, json: true, command: 'start', result }); else { const { printResult } = await import('../lib/output.js'); printResult({ json: false, data: result, text }); }
    process.exitCode = 1;
    return;
  }
  if (detected.kind === 'existing') {
    const result = makeResult({ ok: false, command: 'start', state: 'needs_fix', summary: 'Project found, but VibeBackbone is not set up yet.', issues: [{ code: 'NOT_ADOPTED', message: 'Existing project needs VibeBackbone setup.', safeFix: true }], next: [{ label: 'Set up this project', command: 'vb adopt' }], learn: [{ title: 'What adopt does', command: 'vb help' }] });
    const text = result.summary;
    if (json) await emitResult({ cwd, json: true, command: 'start', result }); else { const { printResult } = await import('../lib/output.js'); printResult({ json: false, data: result, text }); }
    process.exitCode = 1;
    return;
  }

  const out = await applySafeFixes(cwd, { dryRun: !!values['dry-run'], installTools: !!values['install-tools'] });
  const result = makeResult({
    ok: out.state !== 'blocked',
    command: 'start',
    state: out.state,
    summary: out.state === 'ready' ? 'Project is ready.' : 'Project needs attention.',
    issues: out.issues,
    actions: out.actions,
    next: out.state === 'ready' ? [{ label: 'Run project', command: 'vb run' }] : [{ label: 'Fix project', command: 'vb fix' }],
    learn: [{ title: 'Simple help', command: 'vb help' }],
  });
  const lines = [result.summary];
  if (out.actions.length) { lines.push('What changed:'); for (const a of out.actions) lines.push(`- ${a.detail}`); }
  if (out.issues.length) { lines.push('Needs attention:'); for (const i of out.issues) lines.push(`- ${i.message}`); }
  const text = lines.join('\n');
  if (json) await emitResult({ cwd, json: true, command: 'start', result }); else { const { printResult } = await import('../lib/output.js'); printResult({ json: false, data: result, text }); }
  if (out.state === 'blocked') process.exitCode = 1;
}
