import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { readStatus } from '../lib/project-state.js';
import { readPids, isPidAlive } from '../lib/processes.js';
import { wantsJson, printResult } from '../lib/output.js';

export async function status(argv) {
  let values;
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })); }
  catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log('Usage: vibe-backbone status [--json]\n\nShow project status for humans or agents.'); return; }
  const cwd = process.cwd();
  const s = await readStatus(cwd);
  const pids = await readPids(cwd);
  const workers = {};
  for (const [name, info] of Object.entries(pids.workers || {})) workers[name] = { ...info, alive: isPidAlive(info.pid) };
  const data = { ok: true, command: 'status', ...s, workers };
  const text = `State: ${s.state || 'unknown'}${s.mode ? ` (${s.mode})` : ''}${s.build?.status ? `\nBuild: ${s.build.status}` : ''}${s.quality ? `\nQuality: ${s.quality.ok ? 'ok' : 'issues'}` : ''}${Object.keys(workers).length ? `\nWorkers: ${Object.entries(workers).map(([k,v])=>`${k}=${v.alive?'running':'stopped'}`).join(', ')}` : ''}`;
  printResult({ json: wantsJson(argv), data, text });
}
