import path from 'node:path';
import fs from 'fs-extra';
import { execSync } from 'node:child_process';

const SECRET_PATTERNS = [
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN (RSA|EC|OPENSSH) PRIVATE KEY-----/,
  /ghp_[A-Za-z0-9]{20,}/,
  /sk-[A-Za-z0-9]{20,}/,
];

export async function quickQualityCheck(cwd, { full = false } = {}) {
  const issues = [];
  const warnings = [];
  // secret scan (lightweight)
  const candidates = ['.env', '.env.local'];
  for (const f of candidates) {
    if (await fs.pathExists(path.join(cwd, f))) {
      // ensure gitignored
      const gi = await fs.readFile(path.join(cwd, '.gitignore'), 'utf8').catch(() => '');
      if (!gi.includes('.env')) warnings.push('.env may not be ignored by git.');
    }
  }
  // scan tracked-like source files for obvious secrets
  const scanDirs = ['src', 'app', 'game', 'public'].filter(async () => true);
  for (const d of scanDirs) {
    const dir = path.join(cwd, d);
    if (!(await fs.pathExists(dir))) continue;
    const files = await fs.readdir(dir).catch(() => []);
    for (const f of files.slice(0, 50)) {
      const full = path.join(dir, f);
      const stat = await fs.stat(full).catch(() => null);
      if (!stat?.isFile()) continue;
      const text = await fs.readFile(full, 'utf8').catch(() => '');
      for (const re of SECRET_PATTERNS) if (re.test(text)) issues.push(`Possible secret found in ${path.relative(cwd, full)}`);
    }
  }

  // optional heavier scripts
  if (full) {
    const pkgPath = path.join(cwd, 'package.json');
    if (await fs.pathExists(pkgPath)) {
      const pkg = await fs.readJson(pkgPath).catch(() => ({}));
      const scripts = pkg.scripts || {};
      for (const s of ['lint', 'typecheck', 'test']) {
        if (!scripts[s]) continue;
        try { execSync(`npm run ${s} --silent`, { cwd, stdio: 'ignore', timeout: 120000 }); }
        catch { issues.push(`Script failed: npm run ${s}`); }
      }
    }
  }
  return { ok: issues.length === 0, issues, warnings };
}
