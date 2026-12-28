import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { queryIndex, buildIndex } from '../lib/indexer.js';
import { wantsJson, printResult } from '../lib/output.js';

export async function map(argv) {
  let values, positionals;
  try {
    ({ values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { json: { type: 'boolean' }, limit: { type: 'string' }, help: { type: 'boolean', short: 'h' } } }));
  } catch (e) { throw new CliError(e.message); }
  if (values.help) {
    console.log('Usage: vibe-backbone map "<question>" [--json] [--limit 8]\n\nFind the most relevant files/symbols for a task.');
    return;
  }
  const question = positionals.join(' ').trim();
  if (!question) throw new CliError('Missing question. Example: vibe-backbone map "where is login handled?"');
  const cwd = process.cwd();
  let result = await queryIndex(cwd, question, Number(values.limit || 8));
  if (result.error) {
    await buildIndex(cwd);
    result = await queryIndex(cwd, question, Number(values.limit || 8));
  }
  const json = wantsJson(argv);
  const text = result.matches?.length
    ? [`Top matches for: ${question}`, ...result.matches.map((m, i) => `${i + 1}. ${m.path}${m.line ? ':' + m.line : ''} (${m.reason})`)].join('\n')
    : `No matches for: ${question}`;
  printResult({ json, data: { ok: true, command: 'map', ...result }, text });
}
