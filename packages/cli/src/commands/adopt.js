import path from 'node:path';
import fs from 'fs-extra';
import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { wantsJson } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';
import { detectStack } from '../lib/detect.js';
import { writeConfig, configExists } from '../lib/config.js';
import { loadRulesPackage, syncRules } from '../lib/rules.js';
import { ensureVbDir, writeStatus } from '../lib/project-state.js';
import { syncSkills } from '../lib/skills.js';
import { buildIndex } from '../lib/indexer.js';
import { renderTemplate } from '../templates/render.js';
import { PLATFORMS, STACKS, ARCHITECTURES, DOMAINS, DESIGN, GITIGNORE_BASE } from '../templates/layouts.js';
import { checkStructure } from '../lib/structure.js';

export async function adopt(argv) {
  let values;
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, force: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })); }
  catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log('Usage: vibe-backbone adopt [--dry-run] [--json]\n\nAdd VibeBackbone to an existing project safely (no overwrites).'); return; }

  const cwd = process.cwd();
  const json = wantsJson(argv);
  const dryRun = !!values['dry-run'];
  const actions = [];
  const issues = [];

  const detected = await detectStack(cwd);
  const stackDef = STACKS[detected.stack] || STACKS.nextjs;
  const platform = detected.platform || 'web';
  const design = DESIGN[platform]?.[0]?.value || 'none';
  const name = path.basename(cwd);

  // config
  const cfgPath = path.join(cwd, 'vibe-backbone.config.json');
  if (await configExists(cwd)) {
    actions.push({ id: 'config', status: 'skipped', detail: 'vibe-backbone.config.json already exists.' });
  } else {
    const cliPkg = JSON.parse(await fs.readFile(new URL('../../package.json', import.meta.url), 'utf8'));
    const config = {
      version: 1,
      vibeBackboneVersion: cliPkg.version,
      project: { name, platform, stack: detected.stack, arch: 'layered', design, domain: 'none', profile: 'mvp', adopted: true },
      stack: detected.stack,
      profile: 'mvp',
      rules: { include: ['*'], exclude: [] },
      domains: [],
      envValidator: '',
    };
    if (!dryRun) await writeConfig(cwd, config);
    actions.push({ id: 'config', status: dryRun ? 'suggested' : 'applied', detail: `Created vibe-backbone.config.json (detected ${detected.stack}, ${detected.confidence} confidence).` });
  }

  // guardrails
  try {
    const config = JSON.parse(await fs.readFile(cfgPath, 'utf8').catch(() => '{}'));
    const pkg = await loadRulesPackage(cwd);
    const r = await syncRules({ cwd, config: { ...config, stack: config.stack || detected.stack, rules: config.rules || { include: ['*'], exclude: [] }, domains: config.domains || [] }, pkg, force: false, dryRun });
    const changed = [...r.added, ...r.updated];
    if (changed.length) actions.push({ id: 'guardrails', status: dryRun ? 'suggested' : 'applied', detail: `Guardrails: ${changed.join(', ')}` });
    else actions.push({ id: 'guardrails', status: 'skipped', detail: 'Guardrails already up to date.' });
  } catch (e) {
    issues.push({ code: 'GUARDRAIL_ERROR', message: e.message, safeFix: false });
  }

  // AGENTS.md / llms.txt (only if missing)
  try {
    const pkg = await loadRulesPackage(cwd);
    const tplDir = path.join(pkg.distDir, 'templates');
    for (const [tpl, out] of [['AGENTS.md.tmpl', 'AGENTS.md'], ['llms.txt.tmpl', 'llms.txt']]) {
      const outPath = path.join(cwd, out);
      if (await fs.pathExists(outPath)) { actions.push({ id: out, status: 'skipped', detail: `${out} already exists.` }); continue; }
      const tplText = await fs.readFile(path.join(tplDir, tpl), 'utf8');
      const content = renderTemplate(tplText, { name, platform: PLATFORMS[platform]?.label || platform, stack: stackDef.label, lang: stackDef.lang, architecture: ARCHITECTURES['layered'].label, design, domain: DOMAINS.none, envPath: '', configFile: 'vibe-backbone.config.json' });
      if (!dryRun) await fs.outputFile(outPath, content);
      actions.push({ id: out, status: dryRun ? 'suggested' : 'applied', detail: `Created ${out}.` });
    }
  } catch (e) {
    issues.push({ code: 'AGENT_DOCS_ERROR', message: e.message, safeFix: true });
  }

  // .env bootstrap only if example exists
  const envExample = path.join(cwd, '.env.example');
  const envFile = path.join(cwd, '.env');
  if (await fs.pathExists(envExample) && !(await fs.pathExists(envFile))) {
    if (!dryRun) await fs.copy(envExample, envFile);
    actions.push({ id: 'create_env', status: dryRun ? 'suggested' : 'applied', detail: 'Created .env from .env.example.' });
  }

  // .gitignore only if missing
  const gi = path.join(cwd, '.gitignore');
  if (!(await fs.pathExists(gi))) {
    if (!dryRun) await fs.outputFile(gi, GITIGNORE_BASE.join('\n') + '\n.vibe-backbone/logs/\n');
    actions.push({ id: 'gitignore', status: dryRun ? 'suggested' : 'applied', detail: 'Created .gitignore.' });
  } else {
    actions.push({ id: 'gitignore', status: 'skipped', detail: '.gitignore already exists.' });
  }

  // skills + index + state
  try {
    if (!dryRun) {
      await ensureVbDir(cwd);
      await syncSkills(cwd, { stack: detected.stack, profile: 'mvp' });
      await buildIndex(cwd);
      await writeStatus(cwd, { state: 'ready', project: { name, platform, stack: detected.stack, profile: 'mvp', adopted: true } });
    }
    actions.push({ id: 'index_skills', status: dryRun ? 'suggested' : 'applied', detail: 'Skills and project index ready.' });
  } catch (e) {
    issues.push({ code: 'INDEX_ERROR', message: e.message, safeFix: true });
  }

  const structure = await checkStructure(cwd, detected.stack);
  if (structure.missing.length) actions.push({ id: 'structure', status: 'suggested', detail: `Recommended folders missing (not auto-moved): ${structure.missing.join(', ')}` });
  const result = makeResult({
    ok: !issues.some(i => !i.safeFix),
    command: 'adopt',
    state: issues.some(i => !i.safeFix) ? 'needs_fix' : 'ready',
    summary: `VibeBackbone ${dryRun ? 'can be added' : 'added'} safely (detected ${detected.stack}, ${detected.confidence} confidence).`,
    issues,
    actions,
    next: [{ label: 'Check project', command: 'vb start' }],
    learn: [{ title: 'Simple help', command: 'vb help' }],
    detected,
    structure,
  });
  const lines = [result.summary, 'What changed:'];
  for (const a of actions) lines.push(`- ${a.status}: ${a.detail}`);
  if (issues.length) { lines.push('Needs attention:'); for (const i of issues) lines.push(`- ${i.message}`); }
  const text = lines.join('\n');
  if (json) await emitResult({ cwd, json: true, command: 'adopt', result });
  else { const { printResult } = await import('../lib/output.js'); printResult({ json: false, data: result, text }); }
}
