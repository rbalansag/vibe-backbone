import path from 'node:path';
import fs from 'fs-extra';
import { parseArgs } from 'node:util';
import { execSync } from 'node:child_process';
import { loadConfig } from '../lib/config.js';
import { loadRulesPackage, buildPlan } from '../lib/rules.js';
import { CliError } from '../lib/errors.js';
import { readSkills } from '../lib/skills.js';
import { loadIndex } from '../lib/indexer.js';
import { writeStatus } from '../lib/project-state.js';
import { wantsJson, printResult } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';
import { checkToolchain, installMissingTools } from '../lib/toolchains.js';
import { readFile } from 'node:fs/promises';

const HELP = `Usage: vibe-backbone doctor [--json] [--fix]

Check if your project looks healthy (rules, config, env, git).`;

export async function doctor(argv) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: { help: { type: 'boolean', short: 'h' }, json: { type: 'boolean' }, fix: { type: 'boolean' }, 'install-tools': { type: 'boolean' } } }));
  } catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log(HELP); return; }

  const cwd = process.cwd();
  const json = wantsJson(argv);
  const items = [];
  const issues = [];
  const warnings = [];
  const actions = [];
  const add = (level, msg, action) => {
    items.push({ level, msg, action });
    if (level === 'warn') warnings.push(msg);
    if (level === 'bad') issues.push(msg);
    if (action) actions.push(action);
    if (!json) {
      const tag = level === 'ok' ? 'OK  ' : level === 'warn' ? 'WARN  ' : 'MISS  ';
      console.log(`${tag}${msg}`);
    }
  };
  const ok = (msg) => add('ok', msg);
  const warn = (msg, action) => add('warn', msg, action);
  const bad = (msg, action) => add('bad', msg, action);

  let config;
  try {
    config = await loadConfig(cwd);
    ok('vibe-backbone.config.json found.');
  } catch (e) {
    bad(`config: ${e.message}`);
    const result = makeResult({ ok: false, command: 'doctor', state: 'blocked', summary: String(e.message), issues: [{ code: 'CONFIG_MISSING', message: String(e.message), safeFix: false }], warnings, actions: [{ id: 'vb adopt', status: 'suggested', detail: 'Run: vb adopt' }], next: [{ label: 'Adopt existing project', command: 'vb adopt' }], learn: [{ title: 'Simple help', command: 'vb help' }], items });
    await writeStatus(cwd, { state: 'blocked', health: { issues: 1, warnings: warnings.length, checkedAt: new Date().toISOString() } }).catch(() => {});
    if (json) await emitResult({ cwd, json: true, command: 'doctor', result });
    else { console.log('\nProject check finished with problems.'); const { formatNext } = await import('../lib/output.js'); console.log(formatNext(result)); }
    process.exitCode = 1;
    return;
  }

  try {
    const pkg = await loadRulesPackage(cwd);
    const plan = await buildPlan({ cwd, config, pkg });
    const planIssues = plan.entries.filter((e) => e.status !== 'current');
    if (planIssues.length === 0) ok('VIBEBACKBONE.md is up to date.');
    else for (const i of planIssues) bad(`${i.target}: ${i.status}`, 'vb fix');
  } catch (e) {
    bad(`guardrails check failed: ${e.message}`, 'vb fix');
  }

  if (config.envValidator) {
    const p = path.join(cwd, config.envValidator);
    if (await fs.pathExists(p)) ok(`Env validator found (${config.envValidator}).`);
    else bad(`Env validator missing (${config.envValidator}).`);
  }

  const envExample = path.join(cwd, '.env.example');
  const envFile = path.join(cwd, '.env');
  const hasEnvExample = await fs.pathExists(envExample);
  const hasEnv = await fs.pathExists(envFile);
  if (hasEnvExample) ok('.env.example found.');
  else warn('.env.example not found (optional but recommended).');
  if (hasEnvExample && !hasEnv) {
    if (values.fix) {
      await fs.copy(envExample, envFile);
      ok('.env created from .env.example.');
    } else {
      warn('.env not found yet. Run "vibe-backbone doctor --fix" or copy .env.example to .env.', 'vb doctor --fix');
    }
  }
  if (hasEnv || (values.fix && hasEnvExample && await fs.pathExists(envFile))) ok('.env found.');

  try {
    execSync('git rev-parse --is-inside-work-tree', { cwd, stdio: 'ignore' });
    const root = execSync('git rev-parse --show-toplevel', { cwd, encoding: 'utf8' }).trim();
    const sameRepo = path.resolve(root) === path.resolve(cwd);
    if (!sameRepo) warn('This folder is inside another git repo (not its own). Run "vibe-backbone save".', 'vb save');
    else {
      ok('Git project ready.');
      try {
        const status = execSync('git status --porcelain', { cwd, encoding: 'utf8' }).trim();
        if (status) warn('You have unsaved changes. Run "vibe-backbone save".', 'vb save');
        else ok('No unsaved changes.');
      } catch {}
    }
  } catch {
    warn('No git repo yet (optional). Run "vibe-backbone save" when ready.', 'vb save');
  }

  for (const f of ['AGENTS.md', 'llms.txt', 'README.md']) {
    if (await fs.pathExists(path.join(cwd, f))) ok(`${f} found.`);
    else warn(`${f} missing.`);
  }

  const skills = await readSkills(cwd);
  if (skills?.skills?.length) ok(`Skills preset ready (${skills.skills.length} skills).`);
  else warn('Skills preset missing.', 'vb skills sync');
  const index = await loadIndex(cwd);
  if (index?.counts) ok(`Project index ready (${index.counts.files} files).`);
  else warn('Project index missing.', 'vb index');

  try {
    const cliPkg = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
    if (config.vibeBackboneVersion && config.vibeBackboneVersion !== cliPkg.version) {
      warn(`Project was created with VibeBackbone ${config.vibeBackboneVersion}, current CLI is ${cliPkg.version}.`, 'vb up');
    } else {
      ok(`VibeBackbone version: ${cliPkg.version}.`);
    }
  } catch {}

  if (await fs.pathExists(path.join(cwd, 'package.json'))) {
    if (await fs.pathExists(path.join(cwd, 'node_modules'))) ok('Dependencies installed (node_modules found).');
    else warn('Dependencies not installed yet. Run "npm install".', 'npm install');
    try {
      const pkg = await fs.readJson(path.join(cwd, 'package.json'));
      const scripts = pkg.scripts || {};
      const run = scripts.dev ? 'npm run dev' : scripts.start ? 'npm run start' : null;
      if (run) ok(`Run command: ${run}`);
    } catch {}
  }
  if (await fs.pathExists(path.join(cwd, 'requirements.txt'))) {
    const hasVenv = await fs.pathExists(path.join(cwd, '.venv')) || await fs.pathExists(path.join(cwd, 'venv'));
    if (hasVenv) ok('Python virtual environment found.');
    else warn('Python virtual environment not found yet. Run: python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt', 'python -m venv .venv');
    if (await fs.pathExists(path.join(cwd, 'app/main.py'))) {
      try {
        const main = await fs.readFile(path.join(cwd, 'app/main.py'), 'utf8');
        ok(main.includes('FastAPI') ? 'Run command: uvicorn app.main:app --reload' : 'Run command: python -m app.main');
      } catch { ok('Run command: python -m app.main'); }
    } else if (await fs.pathExists(path.join(cwd, 'game/main.py'))) ok('Run command: python -m game.main');
  }
  if (await fs.pathExists(path.join(cwd, 'go.mod'))) ok('Run command: go run ./cmd/server');
  if (await fs.pathExists(path.join(cwd, 'Cargo.toml'))) ok('Run command: cargo run');
  if (await fs.pathExists(path.join(cwd, 'pubspec.yaml'))) { warn('Flutter deps may need install. Run: flutter pub get', 'flutter pub get'); ok('Run command: flutter run'); }
  if (await fs.pathExists(path.join(cwd, 'public/index.html')) && !(await fs.pathExists(path.join(cwd, 'package.json')))) ok('Run command: npx serve public');
  if (await fs.pathExists(path.join(cwd, 'project.godot'))) ok('Run: open this folder in Godot 4 and press Play.');
  if (await fs.pathExists(path.join(cwd, 'Assets/Scripts/Core/Env.cs'))) ok('Run: open this project in Unity Hub, add Assets to your project, then Play.');
  if (await fs.pathExists(path.join(cwd, 'Sources/App/Core/Env.swift'))) ok('Run: open/create the Xcode project, add Sources/App files, then Run.');
  if (await fs.pathExists(path.join(cwd, 'app/src/main/kotlin/app/core/Env.kt'))) ok('Run: open/create the Android Studio project, add app/ files, then Run.');

  // advanced systems toolchain checks
  const stackId = config.stack || config.project?.stack;
  let tc = checkToolchain(stackId);
  if (tc.checks.length) {
    if (tc.missing.length === 0) ok(`Toolchain ready (${stackId}).`);
    else {
      for (const m of tc.missing) warn(`Missing toolchain: ${m.name}. Install: ${m.installCmd || m.cmd}`, m.installCmd || `install ${m.cmd}`);
      if (values['install-tools']) {
        const inst = await installMissingTools(stackId, { dryRun: false });
        for (const a of inst.actions) ok(`Tool install ${a.tool}: ${a.status} (${a.detail})`);
        tc = inst.toolchain;
      }
    }
  }

  const state = issues.length > 0 ? 'needs_fix' : warnings.length > 0 ? 'ready' : 'ready';
  const next = issues.length > 0
    ? [{ label: 'Fix project', command: 'vb fix' }]
    : [{ label: 'Run project', command: 'vb run' }];
  const result = makeResult({
    ok: issues.length === 0,
    command: 'doctor',
    state,
    summary: issues.length > 0 ? `${issues.length} problem(s) found.` : warnings.length > 0 ? `Healthy with ${warnings.length} warning(s).` : 'Project looks healthy.',
    issues: issues.map((m) => ({ code: 'DOCTOR_ISSUE', message: m, safeFix: true })),
    warnings,
    actions: [...new Set(actions)].map((a) => ({ id: a, status: 'suggested', detail: a })),
    next,
    learn: [{ title: 'Simple help', command: 'vb help' }],
    items,
  });
  await writeStatus(cwd, { state, health: { issues: issues.length, warnings: warnings.length, checkedAt: new Date().toISOString() } }).catch(() => {});

  if (json) {
    await emitResult({ cwd, json: true, command: 'doctor', result });
  } else {
    if (issues.length > 0) console.log(`\nProject check finished with ${issues.length} problem(s).`);
    else if (warnings.length > 0) console.log(`\nProject looks healthy, with ${warnings.length} warning(s).`);
    else console.log('\nProject looks healthy.');
    const { formatNext } = await import('../lib/output.js');
    const extra = formatNext(result);
    if (extra) console.log(extra);
  }
  if (issues.length > 0) process.exitCode = 1;
}
