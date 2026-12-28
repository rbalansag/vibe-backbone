import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { runGates } from '../lib/gates.js';
import { wantsJson } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';
import { writeStatus } from '../lib/project-state.js';

export async function quality(argv) {
  let values;
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, full: { type: 'boolean' }, 'install-tools': { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })); }
  catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log('Usage: vibe-backbone quality [--full] [--install-tools] [--json]\n\nRun quality/security gates. Installs missing gate tools only when --install-tools is passed.'); return; }
  const cwd = process.cwd();
  const level = values.full ? 'ready' : 'fast';
  if (values['install-tools']) {
    const { loadConfig } = await import('../lib/config.js');
    const { installRelevantTools } = await import('../lib/tooling.js');
    const config = await loadConfig(cwd).catch(() => ({}));
    await installRelevantTools(cwd, config, { includeGates: true, dryRun: false });
  }
  const out = await runGates(cwd, { level });
  const result = makeResult({
    ok: out.ok,
    command: 'quality',
    state: out.ok ? 'ready' : 'needs_fix',
    summary: out.summary,
    issues: out.issues.map(m => ({ code: 'QUALITY', message: m, safeFix: false })),
    actions: out.ok ? [] : [{ id: 'fix_issues', status: 'suggested', detail: 'Fix reported issues, then run vb quality again.' }],
    next: out.ok ? [{ label: 'Build', command: 'vb build' }] : [{ label: 'Fix issues', command: 'vb fix' }],
    learn: [{ title: 'Tools for this project', command: 'vb tools' }],
    level: out.level,
    gates: out.results,
    warnings: out.warnings,
  });
  await writeStatus(cwd, { state: result.state, quality: { ok: out.ok, issues: out.issues.length, checkedAt: new Date().toISOString() } }).catch(() => {});
  const text = [out.summary, ...out.results.map(r => `- ${r.gate}: ${r.status}${r.reason ? ` (${r.reason})` : ''}`), ...(out.issues.length ? ['Issues:', ...out.issues.map(i => `- ${i}`)] : [])].join('\n');
  if (wantsJson(argv)) await emitResult({ cwd, json: true, command: 'quality', result });
  else { const { printResult } = await import('../lib/output.js'); printResult({ json: false, data: result, text }); }
  if (!out.ok) process.exitCode = 1;
}
