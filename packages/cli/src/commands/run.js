import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { wantsJson, printResult } from '../lib/output.js';
import { makeResult } from '../lib/result.js';
import { dev } from './dev.js';

export async function run(argv) {
  let values;
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, once: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } }, allowPositionals: true })); }
  catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log('Usage: vibe-backbone run [--once] [--json]\n\nRun your project (uses dev supervisor).'); return; }
  // delegate to dev
  if (wantsJson(argv) && values.once) {
    return dev(argv);
  }
  console.log('Starting your project...');
  console.log('Tip: use "vb run --once --json" for agent mode.');
  return dev(argv);
}
