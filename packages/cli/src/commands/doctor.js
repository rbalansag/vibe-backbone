import path from 'node:path';
import fs from 'fs-extra';
import { parseArgs } from 'node:util';
import { execSync } from 'node:child_process';
import { loadConfig } from '../lib/config.js';
import { loadRulesPackage, buildPlan } from '../lib/rules.js';
import { CliError } from '../lib/errors.js';
import { readSkills } from '../lib/skills.js';
import { loadIndex } from '../lib/indexer.js';

const HELP = `Usage: vibe-backbone doctor

Check if your project looks healthy (rules, config, env, git).`;

let warnings = 0;
function ok(msg) { console.log(`OK  ${msg}`); }
function warn(msg) { warnings++; console.log(`WARN  ${msg}`); }
function bad(msg) { console.log(`MISS  ${msg}`); }

export async function doctor(argv) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: { help: { type: 'boolean', short: 'h' } } }));
  } catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log(HELP); return; }

  const cwd = process.cwd();
  let problems = 0;

  // config
  let config;
  try {
    config = await loadConfig(cwd);
    ok('vibe-backbone.config.json found.');
  } catch (e) {
    bad(`config: ${e.message}`);
    console.log('\nProject check finished with problems.');
    process.exitCode = 1;
    return;
  }

  // guardrails doc
  try {
    const pkg = await loadRulesPackage(cwd);
    const plan = await buildPlan({ cwd, config, pkg });
    const issues = plan.entries.filter((e) => e.status !== 'current');
    if (issues.length === 0) ok('VIBEBACKBONE.md is up to date.');
    else {
      for (const i of issues) { bad(`${i.target}: ${i.status}`); problems++; }
    }
  } catch (e) {
    bad(`guardrails check failed: ${e.message}`); problems++;
  }

  // env validator
  if (config.envValidator) {
    const p = path.join(cwd, config.envValidator);
    if (await fs.pathExists(p)) ok(`Env validator found (${config.envValidator}).`);
    else { bad(`Env validator missing (${config.envValidator}).`); problems++; }
  }

  // env files
  const hasEnvExample = await fs.pathExists(path.join(cwd, '.env.example'));
  const hasEnv = await fs.pathExists(path.join(cwd, '.env'));
  if (hasEnvExample) ok('.env.example found.');
  else warn('.env.example not found (optional but recommended).');
  if (hasEnvExample && !hasEnv) warn('.env not found yet. Copy .env.example to .env and fill in values.');
  if (hasEnv) ok('.env found.');

  // git
  try {
    execSync('git rev-parse --is-inside-work-tree', { cwd, stdio: 'ignore' });
    const root = execSync('git rev-parse --show-toplevel', { cwd, encoding: 'utf8' }).trim();
    const sameRepo = path.resolve(root) === path.resolve(cwd);
    if (!sameRepo) {
      warn('This folder is inside another git repo (not its own). Run "vibe-backbone save" to set up this project.');
    } else {
      ok('Git project ready.');
      try {
        const status = execSync('git status --porcelain', { cwd, encoding: 'utf8' }).trim();
        if (status) warn('You have unsaved changes. Run "vibe-backbone save" to save them to GitHub.');
        else ok('No unsaved changes.');
      } catch {}
    }
  } catch {
    warn('No git repo yet (optional). Run "vibe-backbone save" when you want to save to GitHub.');
  }

  // docs
  for (const f of ['AGENTS.md', 'llms.txt', 'README.md']) {
    if (await fs.pathExists(path.join(cwd, f))) ok(`${f} found.`);
    else warn(`${f} missing.`);
  }

  // agent setup
  const skills = await readSkills(cwd);
  if (skills?.skills?.length) ok(`Skills preset ready (${skills.skills.length} skills).`);
  else warn('Skills preset missing. Run "vibe-backbone skills sync".');
  const index = await loadIndex(cwd);
  if (index?.counts) ok(`Project index ready (${index.counts.files} files).`);
  else warn('Project index missing. Run "vibe-backbone index".');

  // install basics
  if (await fs.pathExists(path.join(cwd, 'package.json'))) {
    if (await fs.pathExists(path.join(cwd, 'node_modules'))) ok('Dependencies installed (node_modules found).');
    else warn('Dependencies not installed yet. Run "npm install".');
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
    else warn('Python virtual environment not found yet. Run: python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt');
    if (await fs.pathExists(path.join(cwd, 'app/main.py'))) {
      try {
        const main = await fs.readFile(path.join(cwd, 'app/main.py'), 'utf8');
        if (main.includes('FastAPI')) ok('Run command: uvicorn app.main:app --reload');
        else ok('Run command: python -m app.main');
      } catch { ok('Run command: python -m app.main'); }
    } else if (await fs.pathExists(path.join(cwd, 'game/main.py'))) {
      ok('Run command: python -m game.main');
    }
  }
  if (await fs.pathExists(path.join(cwd, 'go.mod'))) ok('Run command: go run ./cmd/server');
  if (await fs.pathExists(path.join(cwd, 'Cargo.toml'))) ok('Run command: cargo run');
  if (await fs.pathExists(path.join(cwd, 'pubspec.yaml'))) {
    warn('Flutter deps may need install. Run: flutter pub get');
    ok('Run command: flutter run');
  }
  if (await fs.pathExists(path.join(cwd, 'public/index.html')) && !(await fs.pathExists(path.join(cwd, 'package.json')))) {
    ok('Run command: npx serve public');
  }
  if (await fs.pathExists(path.join(cwd, 'project.godot'))) ok('Run: open this folder in Godot 4 and press Play.');
  if (await fs.pathExists(path.join(cwd, 'Assets/Scripts/Core/Env.cs'))) ok('Run: open this project in Unity Hub, add Assets to your project, then Play.');
  if (await fs.pathExists(path.join(cwd, 'Sources/App/Core/Env.swift'))) ok('Run: open/create the Xcode project, add Sources/App files, then Run.');
  if (await fs.pathExists(path.join(cwd, 'app/src/main/kotlin/app/core/Env.kt'))) ok('Run: open/create the Android Studio project, add app/ files, then Run.');

  if (problems > 0) {
    console.log(`\nProject check finished with ${problems} problem(s).`);
    process.exitCode = 1;
  } else if (warnings > 0) {
    console.log(`\nProject looks healthy, with ${warnings} warning(s).`);
  } else {
    console.log('\nProject looks healthy.');
  }
}
