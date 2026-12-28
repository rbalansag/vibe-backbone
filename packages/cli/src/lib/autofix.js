import path from 'node:path';
import fs from 'fs-extra';
import { loadConfig } from './config.js';
import { loadRulesPackage, syncRules } from './rules.js';
import { syncSkills } from './skills.js';
import { buildIndex } from './indexer.js';
import { ensureVbDir, writeStatus } from './project-state.js';
import { checkToolchain, installMissingTools } from './toolchains.js';

export async function detectProject(cwd) {
  const hasConfig = await fs.pathExists(path.join(cwd, 'vibe-backbone.config.json'));
  const hasPackage = await fs.pathExists(path.join(cwd, 'package.json'));
  const hasPy = await fs.pathExists(path.join(cwd, 'requirements.txt')) || await fs.pathExists(path.join(cwd, 'pyproject.toml'));
  const hasGo = await fs.pathExists(path.join(cwd, 'go.mod'));
  const hasCargo = await fs.pathExists(path.join(cwd, 'Cargo.toml'));
  const hasPub = await fs.pathExists(path.join(cwd, 'pubspec.yaml'));
  const hasGodot = await fs.pathExists(path.join(cwd, 'project.godot'));
  const hasUnity = await fs.pathExists(path.join(cwd, 'Assets'));
  const hasAny = hasConfig || hasPackage || hasPy || hasGo || hasCargo || hasPub || hasGodot || hasUnity;
  return { hasConfig, hasAny, kind: hasConfig ? 'vibebackbone' : hasAny ? 'existing' : 'empty' };
}

export async function applySafeFixes(cwd, { dryRun = false, installTools = false } = {}) {
  const actions = [];
  const issues = [];
  const detected = await detectProject(cwd);
  if (!detected.hasConfig) {
    issues.push({ code: 'NOT_ADOPTED', message: 'This project is not set up for VibeBackbone yet.', safeFix: false });
    return { detected, actions, issues, state: 'blocked' };
  }

  let config;
  try { config = await loadConfig(cwd); } catch (e) {
    issues.push({ code: 'CONFIG_BAD', message: e.message, safeFix: false });
    return { detected, actions, issues, state: 'blocked' };
  }

  // .env bootstrap
  const envExample = path.join(cwd, '.env.example');
  const envFile = path.join(cwd, '.env');
  if (await fs.pathExists(envExample) && !(await fs.pathExists(envFile))) {
    if (!dryRun) await fs.copy(envExample, envFile);
    actions.push({ id: 'create_env', status: dryRun ? 'suggested' : 'applied', detail: 'Created .env from .env.example (no overwrite).' });
  }

  // guardrails
  try {
    const pkg = await loadRulesPackage(cwd);
    const r = await syncRules({ cwd, config, pkg, force: false, dryRun });
    const changed = [...r.added, ...r.updated];
    if (changed.length) actions.push({ id: 'sync_guardrails', status: dryRun ? 'suggested' : 'applied', detail: `Guardrails updated: ${changed.join(', ')}` });
    for (const f of r.skipped) issues.push({ code: 'GUARDRAIL_LOCAL_CHANGE', message: `${f} has local changes. Run vb fix --force to replace.`, safeFix: false });
  } catch (e) {
    issues.push({ code: 'GUARDRAIL_ERROR', message: e.message, safeFix: false });
  }

  // skills
  try {
    const stack = config.stack || config.project?.stack || 'unknown';
    const profile = config.profile || config.project?.profile || 'mvp';
    if (!dryRun) await syncSkills(cwd, { stack, profile });
    actions.push({ id: 'sync_skills', status: dryRun ? 'suggested' : 'applied', detail: `Skills preset ready (${stack}).` });
  } catch (e) {
    issues.push({ code: 'SKILLS_ERROR', message: e.message, safeFix: true });
  }

  // index
  try {
    if (!dryRun) await buildIndex(cwd);
    actions.push({ id: 'build_index', status: dryRun ? 'suggested' : 'applied', detail: 'Project index updated.' });
  } catch (e) {
    issues.push({ code: 'INDEX_ERROR', message: e.message, safeFix: true });
  }

  // toolchain check (advanced systems stacks)
  const tc = checkToolchain(config.stack || config.project?.stack);
  if (tc.missing.length) {
    if (installTools) {
      const inst = await installMissingTools(tc.stack, { dryRun });
      for (const a of inst.actions) actions.push({ id: 'install_tool', status: a.status, detail: `${a.tool}: ${a.detail}` });
    } else {
      for (const m of tc.missing.filter(x=>!x.optional)) issues.push({ code: 'TOOLCHAIN_MISSING', message: `Missing ${m.name}. Install: ${m.installCmd || m.cmd}`, safeFix: false, installCmd: m.installCmd || null });
    }
  }

  await ensureVbDir(cwd);
  if (!dryRun) await writeStatus(cwd, { state: issues.some(i => !i.safeFix) ? 'needs_fix' : 'ready', lastFixAt: new Date().toISOString() });
  return { detected, actions, issues, state: issues.some(i => !i.safeFix) ? 'needs_fix' : 'ready' };
}
