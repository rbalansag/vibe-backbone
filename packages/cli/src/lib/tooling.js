import path from 'node:path';
import fs from 'fs-extra';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { checkToolchain, installMissingTools } from './toolchains.js';

function hasCmd(cmd) {
  const r = spawnSync('sh', ['-lc', `command -v ${cmd}`], { stdio: 'ignore' });
  return r.status === 0;
}

function platform() { return os.platform() === 'darwin' ? 'darwin' : 'linux'; }

async function hasAny(cwd, files) { for (const f of files) if (await fs.pathExists(path.join(cwd, f))) return true; return false; }

export async function detectRelevantGateTools(cwd) {
  const p = platform();
  const pkg = await fs.pathExists(path.join(cwd, 'package.json'));
  const lock = await hasAny(cwd, ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock']);
  const py = await hasAny(cwd, ['requirements.txt', 'pyproject.toml', 'poetry.lock']);
  const go = await hasAny(cwd, ['go.mod']);
  const rust = await hasAny(cwd, ['Cargo.toml']);
  const web = await hasAny(cwd, ['next.config.js', 'next.config.mjs', 'nuxt.config.ts', 'nuxt.config.js', 'vite.config.ts', 'vite.config.js', 'public/index.html']);
  const tools = [
    { name: 'gitleaks', cmd: 'gitleaks', why: 'secret scan', relevant: true, install: { darwin: 'brew install gitleaks', linux: 'sudo apt-get update && sudo apt-get install -y gitleaks' } },
    { name: 'semgrep', cmd: 'semgrep', why: 'code scan', relevant: pkg || py || go || rust, install: { darwin: 'brew install semgrep', linux: 'python3 -m pip install semgrep' } },
    { name: 'trivy', cmd: 'trivy', why: 'dependency vulnerability scan', relevant: lock || py || go || rust, install: { darwin: 'brew install trivy', linux: 'sudo apt-get update && sudo apt-get install -y trivy || curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sh -s -- -b /usr/local/bin' } },
    { name: 'osv-scanner', cmd: 'osv-scanner', why: 'lockfile vulnerability scan', relevant: lock || py || go || rust, install: { darwin: 'brew install osv-scanner', linux: 'go install github.com/google/osv-scanner/v2/cmd/osv-scanner@latest' } },
    { name: 'playwright', cmd: 'npx', why: 'web UI smoke tests (optional)', relevant: web && pkg, optional: true, install: { darwin: 'npm i -D @playwright/test && npx playwright install', linux: 'npm i -D @playwright/test && npx playwright install --with-deps' } },
  ];
  const out = [];
  for (const t of tools.filter(x => x.relevant)) {
    const installed = t.name === 'playwright' ? (await fs.pathExists(path.join(cwd, 'node_modules/.bin/playwright'))) : hasCmd(t.cmd);
    out.push({ ...t, installed, installCmd: t.install[p] || t.install.linux || null });
  }
  return out;
}

export async function relevantTools(cwd, config = {}) {
  const stack = config.stack || config.project?.stack;
  const toolchain = stack ? checkToolchain(stack) : { stack, checks: [], missing: [] };
  const gates = await detectRelevantGateTools(cwd);
  return { stack, toolchain, gates };
}

export async function installRelevantTools(cwd, config = {}, { includeGates = false, dryRun = false } = {}) {
  const actions = [];
  const stack = config.stack || config.project?.stack;
  if (stack) {
    const inst = await installMissingTools(stack, { dryRun });
    actions.push(...inst.actions);
  }
  if (includeGates) {
    const gates = await detectRelevantGateTools(cwd);
    for (const t of gates.filter(x => !x.installed && !x.optional)) {
      if (!t.installCmd) { actions.push({ tool: t.name, status: 'manual', detail: `Install ${t.name} manually.` }); continue; }
      if (dryRun) { actions.push({ tool: t.name, status: 'suggested', detail: t.installCmd }); continue; }
      const r = spawnSync('sh', ['-lc', t.installCmd], { stdio: 'inherit' });
      actions.push({ tool: t.name, status: r.status === 0 ? 'installed' : 'failed', detail: t.installCmd });
    }
  }
  return actions;
}
