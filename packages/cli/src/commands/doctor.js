import path from 'node:path';
import fs from 'fs-extra';
import { parseArgs } from 'node:util';
import { execSync } from 'node:child_process';
import { loadConfig } from '../lib/config.js';
import { loadRulesPackage, buildPlan } from '../lib/rules.js';
import { CliError } from '../lib/errors.js';

const HELP = `Usage: vibe-backbone doctor

Check if your project looks healthy (rules, config, env, git).`;

function ok(msg) { console.log(`OK  ${msg}`); }
function warn(msg) { console.log(`WARN  ${msg}`); }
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

  // rules
  try {
    const pkg = await loadRulesPackage(cwd);
    const plan = await buildPlan({ cwd, config, pkg });
    const issues = plan.entries.filter((e) => e.status !== 'current');
    if (issues.length === 0) ok(`Guardrail rules are in sync (${plan.entries.length} checked).`);
    else {
      for (const i of issues) { bad(`rule ${i.target}: ${i.status}`); problems++; }
    }
  } catch (e) {
    bad(`rules check failed: ${e.message}`); problems++;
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
    ok('Git project ready.');
    try {
      const status = execSync('git status --porcelain', { cwd, encoding: 'utf8' }).trim();
      if (status) warn('You have unsaved changes. Run "vibe-backbone save" to save them to GitHub.');
      else ok('No unsaved changes.');
    } catch {}
  } catch {
    warn('Not a git project yet. Run "vibe-backbone save" to set it up.');
  }

  // docs
  for (const f of ['AGENTS.md', 'llms.txt', 'README.md']) {
    if (await fs.pathExists(path.join(cwd, f))) ok(`${f} found.`);
    else warn(`${f} missing.`);
  }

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
    else warn('Python virtual environment not found yet. Create one and install requirements.');
    if (await fs.pathExists(path.join(cwd, 'app/main.py'))) {
      try {
        const main = await fs.readFile(path.join(cwd, 'app/main.py'), 'utf8');
        if (main.includes('FastAPI')) ok('Run command: uvicorn app.main:app --reload');
        else ok('Run command: python -m app.main');
      } catch { ok('Run command: python -m app.main'); }
    }
  }
  if (await fs.pathExists(path.join(cwd, 'go.mod'))) ok('Run command: go run ./cmd/server');
  if (await fs.pathExists(path.join(cwd, 'Cargo.toml'))) ok('Run command: cargo run');
  if (await fs.pathExists(path.join(cwd, 'pubspec.yaml'))) ok('Run command: flutter run');
  if (await fs.pathExists(path.join(cwd, 'public/index.html')) && !(await fs.pathExists(path.join(cwd, 'package.json')))) {
    ok('Run command: npx serve public');
  }

  if (problems > 0) {
    console.log(`\nProject check finished with ${problems} problem(s).`);
    process.exitCode = 1;
  } else {
    console.log('\nProject looks healthy.');
  }
}
