import { parseArgs } from 'node:util';
import { loadConfig } from '../lib/config.js';
import { CliError } from '../lib/errors.js';
import { wantsJson, printResult } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';
import { relevantTools, installRelevantTools } from '../lib/tooling.js';

export async function tools(argv) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, 'install-tools': { type: 'boolean' }, install: { type: 'boolean' }, gates: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } }, allowPositionals: true }));
  } catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log('Usage: vibe-backbone tools [--install] [--gates] [--json]\n\nShow tools needed for this project. Installs only when --install is passed.'); return; }
  const cwd = process.cwd();
  const config = await loadConfig(cwd).catch(() => ({}));
  const rel = await relevantTools(cwd, config);
  let actions = [];
  if (values.install || values['install-tools']) {
    actions = await installRelevantTools(cwd, config, { includeGates: !!values.gates, dryRun: false });
  }
  const after = (values.install || values['install-tools']) ? await relevantTools(cwd, config) : rel;
  const missing = [...after.toolchain.missing.map(m => ({ name: m.name, kind: 'toolchain', installCmd: m.installCmd })), ...after.gates.filter(g => !g.installed).map(g => ({ name: g.name, kind: 'gate', why: g.why, installCmd: g.installCmd }))];
  const result = makeResult({
    command: 'tools',
    state: missing.length ? 'needs_fix' : 'ready',
    summary: missing.length ? `${missing.length} tool(s) missing for this project.` : 'All relevant tools are ready.',
    actions,
    issues: missing.map(m => ({ code: 'TOOL_MISSING', message: `${m.name} missing${m.why ? ` (${m.why})` : ''}.`, safeFix: !!m.installCmd, installCmd: m.installCmd })),
    next: missing.length ? [{ label: 'Install missing tools', command: 'vb tools --install --gates' }] : [{ label: 'Run project', command: 'vb run' }],
    toolchain: after.toolchain,
    gates: after.gates,
  });
  const lines = [result.summary, '', 'Toolchain:'];
  if (after.toolchain.checks?.length) for (const c of after.toolchain.checks) lines.push(`- ${c}`);
  else lines.push('- none needed for this stack');
  if (after.toolchain.missing.length) { lines.push('Missing toolchain:'); for (const m of after.toolchain.missing) lines.push(`- ${m.name}: ${m.installCmd || 'manual install'}`); }
  lines.push('', 'Gate tools (only relevant to this project):');
  for (const g of after.gates) lines.push(`- ${g.installed ? 'ok' : 'missing'} ${g.name} (${g.why})${!g.installed && g.installCmd ? ` -> ${g.installCmd}` : ''}`);
  await emitResult({ cwd, json: wantsJson(argv), command: 'tools', result, text: lines.join('\n') });
}
