import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import path from 'node:path';
import fs from 'fs-extra';
import { CliError } from './errors.js';

const LOCK_FILE = '.vibe-backbone-lock.json';
const RULES_PKG = '@rbalansag/vibe-backbone-rules';
export const RULES_DOC = 'VIBEBACKBONE.md';

export const normalize = (s) => s.replace(/\r\n/g, '\n');
export const hash = (s) => createHash('sha256').update(s).digest('hex');

/** Resolve the rules package: prefer the one installed in the project, fall back to the CLI's own dependency. */
export async function loadRulesPackage(cwd) {
  const requirers = [createRequire(path.join(cwd, 'package.json')), createRequire(import.meta.url)];
  let pkgJson = null;
  for (const req of requirers) {
    try {
      pkgJson = req.resolve(`${RULES_PKG}/package.json`);
      break;
    } catch {
      /* try next */
    }
  }
  if (!pkgJson) {
    throw new CliError(`Cannot find ${RULES_PKG}. Install it with: npm i -D ${RULES_PKG}`);
  }
  const distDir = path.join(path.dirname(pkgJson), 'dist');
  const manifestFile = path.join(distDir, 'manifest.json');
  if (!(await fs.pathExists(manifestFile))) {
    throw new CliError(`${RULES_PKG} is not built (missing ${manifestFile}). In the monorepo run: npm run build`);
  }
  const manifest = await fs.readJson(manifestFile);
  return { distDir, manifest };
}

export function selectFiles(manifest, config) {
  const include = config.rules?.include ?? ['*'];
  const exclude = config.rules?.exclude ?? [];

  const core = manifest.rules
    .filter((r) => (include.includes('*') || include.includes(r.slug)) && !exclude.includes(r.slug))
    .map((r) => ({ slug: r.slug, target: r.file, source: `rules/${r.file}` }));

  const domains = (config.domains ?? []).map((d) => {
    const entry = manifest.domains.find((x) => x.slug === d);
    if (!entry) {
      const known = manifest.domains.map((x) => x.slug).join(', ');
      throw new CliError(`Unknown domain overlay "${d}" in ${'vibe-backbone.config.json'}. Available: ${known}`);
    }
    return { slug: `domain-${d}`, target: `domain-${entry.file}`, source: `domains/${entry.file}` };
  });

  return [...core, ...domains];
}

function stripFrontmatter(text) {
  return text.replace(/^---\n[\s\S]*?\n---\n?/, '').trim();
}

async function readLock(cwd) {
  try {
    const lock = await fs.readJson(path.join(cwd, LOCK_FILE));
    return { hash: lock.hash ?? null, files: lock.files ?? {} };
  } catch {
    return { hash: null, files: {} };
  }
}

async function buildDoc({ config, pkg }) {
  const parts = [
    '# VibeBackbone Guardrails',
    '',
    'This file is managed by VibeBackbone. It is plain documentation for any coding agent (Claude, Codex, Copilot, Cursor, etc.).',
    'If you want to change project behavior, update `vibe-backbone.config.json` and run `vibe-backbone sync`.',
    '',
  ];
  const entries = [];
  for (const f of selectFiles(pkg.manifest, config)) {
    const raw = normalize(await fs.readFile(path.join(pkg.distDir, f.source), 'utf8'));
    const body = stripFrontmatter(raw);
    parts.push(`## ${f.slug}`);
    parts.push('');
    parts.push(body);
    parts.push('');
    entries.push({ ...f, srcHash: hash(raw) });
  }
  return { content: parts.join('\n').trimEnd() + '\n', entries };
}

/**
 * Compare managed doc against the installed package.
 * status: missing | current | outdated (untouched locally, package moved on) | modified (changed locally)
 */
export async function buildPlan({ cwd, config, pkg }) {
  const lock = await readLock(cwd);
  const doc = await buildDoc({ config, pkg });
  const srcHash = hash(doc.content);
  const targetPath = path.join(cwd, RULES_DOC);
  let status;
  if (!(await fs.pathExists(targetPath))) {
    status = 'missing';
  } else {
    const localHash = hash(normalize(await fs.readFile(targetPath, 'utf8')));
    if (localHash === srcHash) status = 'current';
    else if (lock.hash === localHash) status = 'outdated';
    else status = 'modified';
  }
  return {
    dir: cwd,
    lock,
    content: doc.content,
    srcHash,
    entries: [{ target: RULES_DOC, targetPath, status, srcHash }],
  };
}

/** Apply the plan. Never overwrites a locally modified doc unless forced. */
export async function syncRules({ cwd, config, pkg, force = false, dryRun = false }) {
  const plan = await buildPlan({ cwd, config, pkg });
  const result = { added: [], updated: [], unchanged: [], skipped: [], forced: [] };
  const e = plan.entries[0];

  if (e.status === 'current') {
    result.unchanged.push(e.target);
  } else if (e.status === 'modified' && !force) {
    result.skipped.push(e.target);
  } else {
    if (!dryRun) {
      await fs.outputFile(e.targetPath, plan.content);
      await fs.outputJson(path.join(cwd, LOCK_FILE), { hash: plan.srcHash }, { spaces: 2 });
    }
    if (e.status === 'missing') result.added.push(e.target);
    else if (e.status === 'modified') result.forced.push(e.target);
    else result.updated.push(e.target);
  }

  if (!dryRun && e.status === 'current') {
    await fs.outputJson(path.join(cwd, LOCK_FILE), { hash: plan.srcHash }, { spaces: 2 });
  }
  return result;
}
