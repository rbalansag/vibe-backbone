import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { wantsJson } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';
import { stopWorkers } from '../lib/processes.js';
import { writeStatus } from '../lib/project-state.js';

export async function stop(argv) {
  let values;
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })); }
  catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log('Usage: vibe-backbone stop [--json]\n\nStop background VibeBackbone workers for this project.'); return; }
  const cwd = process.cwd();
  const stopped = await stopWorkers(cwd);
  await writeStatus(cwd, { state: 'stopped', workers: {} }).catch(() => {});
  const result = makeResult({ command: 'stop', state: 'ready', summary: 'Background workers stopped.', actions: stopped.map(s => ({ id: 'stop', status: s.status, detail: `${s.name}: ${s.status}` })), next: [{ label: 'Start project', command: 'vb start' }] });
  const text = ['Background workers stopped.', ...stopped.map(s => `- ${s.name}: ${s.status}`)].join('\n');
  if (wantsJson(argv)) await emitResult({ cwd, json: true, command: 'stop', result });
  else { const { printResult } = await import('../lib/output.js'); printResult({ json: false, data: result, text }); }
}
