import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { syncSkills, readSkills } from '../lib/skills.js';
import { wantsJson, printResult } from '../lib/output.js';
import { loadConfig } from '../lib/config.js';

export async function skills(argv) {
  let values, positionals;
  try {
    ({ values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, stack: { type: 'string' }, profile: { type: 'string' } } }));
  } catch (e) { throw new CliError(e.message); }
  const action = positionals[0] || 'sync';
  if (values.help || action === 'help') {
    console.log('Usage: vibe-backbone skills [sync|list] [--json]\n\nInstall or show project skill preset.');
    return;
  }
  const cwd = process.cwd();
  if (action === 'list') {
    const manifest = await readSkills(cwd);
    printResult({ json: wantsJson(argv), data: { ok: true, command: 'skills', action, manifest }, text: manifest ? `Skills (${manifest.skills.length}): ${manifest.skills.join(', ')}` : 'No skills manifest found. Run: vb skills sync' });
    return;
  }
  if (action !== 'sync') throw new CliError(`Unknown skills action "${action}". Use sync or list.`);
  const config = await loadConfig(cwd).catch(() => ({}));
  const stack = values.stack || config.stack || 'unknown';
  const profile = values.profile || config.profile || 'mvp';
  const manifest = await syncSkills(cwd, { stack, profile });
  printResult({ json: wantsJson(argv), data: { ok: true, command: 'skills', action, manifest }, text: `Skills ready (${manifest.skills.length}).` });
}
