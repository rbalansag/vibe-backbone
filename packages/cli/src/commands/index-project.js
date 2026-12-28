import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { buildIndex } from '../lib/indexer.js';
import { wantsJson, printResult } from '../lib/output.js';

export async function indexProject(argv) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, embeddings: { type: 'string' } } }));
  } catch (e) { throw new CliError(e.message); }
  if (values.help) {
    console.log('Usage: vibe-backbone index [--json] [--embeddings <none|ollama|openai-compatible>]\n\nBuild local project index for fast lookup.');
    return;
  }
  const index = await buildIndex(process.cwd());
  const json = wantsJson(argv);
  printResult({
    json,
    data: { ok: true, command: 'index', counts: index.counts, generatedAt: index.generatedAt },
    text: `Index ready. Files: ${index.counts.files}, symbols: ${index.counts.symbols}, routes: ${index.counts.routes}.`,
  });
}
