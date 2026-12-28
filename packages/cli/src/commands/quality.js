import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { runGates } from '../lib/gates.js';
import { wantsJson } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';
import { writeStatus } from '../lib/project-state.js';

export async function quality(argv) {
  let values;
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, full: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })); }
  catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log('Usage: vibe-backbone quality [--full] [--json]\n\nRun quality/security gates.'); return; }
  const cwd = process.cwd();
  const level = values.full ? 'ready' : 'fast';
  const out = await runGates(cwd, { level });
  const result = makeResult({
    ok: out.ok,
    command: 'quality',
    state: out.ok ? 'ready' : 'needs_fix',
    summary: out.summary,
    issues: out.issues.map(m => ({ code: 'QUALITY', message: m, safeFix: false })),
    actions: out.ok ? [] : [{ id: 'fix_issues', status: 'suggested', detail: 'Fix reported issues, then run vb quality again.' }],
    next: out.ok ? [{ label: 'Build', command: 'vb build' }] : [{ label: 'Fix issues', command: 'vb fix' }],
    learn: [{ title: 'Quality gates plan', doc: 'docs/QUALITY_GATES_PLAN.md' }],
    level: out.level,
    gates: out.results,
    warnings: out.warnings,
  });
  await writeStatus(cwd, { state: result.state, quality: { ok: out.ok, issues: out.issues.length, checkedAt: new Date().toISOString() } }).catch(() => {});
  if (wantsJson(argv)) await emitResult({ cwd, json: true, command: 'quality', result });
  else {
    console.log(out.summary);
    for (const r of out.results) console.log(`- ${r.gate}: ${r.status}${r.reason ? ` (${r.reason})` : ''}`);
    if (out.issues.length) { console.log('Issues:'); for (const i of out.issues) console.log(`- ${i}`); }
    console.log(`Next step: ${result.next[0].command}`);
  }
  if (!out.ok) process.exitCode = 1;
}
