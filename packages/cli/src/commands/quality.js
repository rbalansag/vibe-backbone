import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { quickQualityCheck } from '../lib/quality.js';
import { wantsJson, printResult } from '../lib/output.js';
import { writeStatus } from '../lib/project-state.js';

export async function quality(argv) {
  let values;
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })); }
  catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log('Usage: vibe-backbone quality [--json]\n\nRun quick quality/security checks.'); return; }
  const cwd = process.cwd();
  const result = await quickQualityCheck(cwd, { full: true });
  const data = { ok: result.ok, command: 'quality', state: result.ok ? 'healthy' : 'needs_fix', ...result };
  await writeStatus(cwd, { state: data.state, quality: { ok: result.ok, issues: result.issues.length, checkedAt: new Date().toISOString() } }).catch(() => {});
  printResult({ json: wantsJson(argv), data, text: result.ok ? 'Quality checks passed.' : `Quality issues:\n- ${result.issues.join('\n- ')}` });
  if (!result.ok) process.exitCode = 1;
}
