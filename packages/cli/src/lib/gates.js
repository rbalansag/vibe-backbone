import path from 'node:path';
import fs from 'fs-extra';
import { spawnSync } from 'node:child_process';

const SECRET_PATTERNS = [
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN (RSA|EC|OPENSSH) PRIVATE KEY-----/,
  /ghp_[A-Za-z0-9]{20,}/,
  /sk-[A-Za-z0-9]{20,}/,
];

function hasCmd(cmd) {
  const r = spawnSync('sh', ['-lc', `command -v ${cmd}`], { stdio: 'ignore' });
  return r.status === 0;
}

function runCmd(cmd, args, cwd, timeout = 120000) {
  const r = spawnSync(cmd, args, { cwd, stdio: 'ignore', timeout });
  return { code: r.status, error: r.error?.message };
}

async function loadGatePolicy(cwd) {
  const p = path.join(cwd, '.vibe-backbone', 'gates.json');
  if (await fs.pathExists(p)) return (await fs.readJson(p).catch(() => ({}))) || {};
  return {};
}

export async function runGates(cwd, { level = 'fast' } = {}) {
  const policy = await loadGatePolicy(cwd);
  if (policy.level) level = policy.level;
  const disabled = new Set(policy.disable || []);
  const timeout = Number(policy.timeoutMs) || 180000;
  const results = [];
  const add = (r) => { if (!disabled.has(r.gate)) results.push(r); };

  // secret pattern scan (always)
  const findings = [];
  for (const d of ['src', 'app', 'game', 'public']) {
    const dir = path.join(cwd, d);
    if (!(await fs.pathExists(dir))) continue;
    for (const f of (await fs.readdir(dir).catch(() => [])).slice(0, 80)) {
      const full = path.join(dir, f);
      const st = await fs.stat(full).catch(() => null);
      if (!st?.isFile()) continue;
      const text = await fs.readFile(full, 'utf8').catch(() => '');
      for (const re of SECRET_PATTERNS) if (re.test(text)) findings.push(path.relative(cwd, full));
    }
  }
  add({ gate: 'secret-patterns', status: findings.length ? 'fail' : 'pass', issues: findings.map(f => `Possible secret in ${f}`) });

  // gitignore env
  if (await fs.pathExists(path.join(cwd, '.env'))) {
    const gi = await fs.readFile(path.join(cwd, '.gitignore'), 'utf8').catch(() => '');
    add({ gate: 'env-ignored', status: gi.includes('.env') ? 'pass' : 'warn', issues: gi.includes('.env') ? [] : ['.env may not be ignored by git.'] });
  }

  // optional external tools
  const toolGates = [
    { name: 'gitleaks', cmd: 'gitleaks', args: ['detect', '--no-git', '--source', '.', '--exit-code', '1'] },
    { name: 'semgrep', cmd: 'semgrep', args: ['--config', 'p/default', '--quiet', '--error'], minLevel: 'ready' },
  ];
  for (const t of toolGates) {
    if (t.minLevel === 'ready' && level === 'fast') { add({ gate: t.name, status: 'skipped', issues: [], reason: 'runs in ready level' }); continue; }
    if (!hasCmd(t.cmd)) { add({ gate: t.name, status: 'skipped', issues: [], reason: `${t.cmd} not installed (install only if needed: vb tools --install --gates)` }); continue; }
    const r = runCmd(t.cmd, t.args, cwd, timeout);
    add({ gate: t.name, status: r.code === 1 ? 'fail' : r.code === 0 ? 'pass' : 'warn', issues: r.code === 1 ? [`${t.name} found issues.`] : [] });
  }

  // trivy/osv/npm audit (deps) on ready
  if (level !== 'fast') {
    if (!hasCmd('trivy')) add({ gate: 'trivy', status: 'skipped', issues: [], reason: 'trivy not installed (install only if needed: vb tools --install --gates)' });
    else if (await fs.pathExists(path.join(cwd, 'package-lock.json')) || await fs.pathExists(path.join(cwd, 'requirements.txt'))) {
      const r = runCmd('trivy', ['fs', '--scanners', 'vuln', '--exit-code', '1', '--severity', 'HIGH,CRITICAL', '.'], cwd, timeout);
      add({ gate: 'trivy', status: r.code === 1 ? 'fail' : r.code === 0 ? 'pass' : 'warn', issues: r.code === 1 ? ['Trivy found high/critical vulnerabilities.'] : [] });
    }
    if (!hasCmd('osv-scanner')) add({ gate: 'osv-scanner', status: 'skipped', issues: [], reason: 'osv-scanner not installed (install only if needed: vb tools --install --gates)' });
    else {
      const r = runCmd('osv-scanner', ['-r', '.'], cwd, timeout);
      add({ gate: 'osv-scanner', status: r.code === 1 ? 'fail' : r.code === 0 ? 'pass' : 'warn', issues: r.code === 1 ? ['osv-scanner found vulnerabilities.'] : [] });
    }
    if (await fs.pathExists(path.join(cwd, 'package-lock.json'))) {
      const r = runCmd('npm', ['audit', '--omit=dev', '--audit-level=high'], cwd, timeout);
      add({ gate: 'npm-audit', status: r.code === 0 ? 'pass' : 'fail', issues: r.code === 0 ? [] : ['npm audit found high vulnerabilities.'] });
    }
  }

  // project scripts
  const pkgPath = path.join(cwd, 'package.json');
  if (await fs.pathExists(pkgPath)) {
    const pkg = await fs.readJson(pkgPath).catch(() => ({}));
    const scripts = pkg.scripts || {};
    for (const s of ['lint', 'typecheck', 'test']) {
      if (!scripts[s]) continue;
      if (level === 'fast' && s === 'test') continue;
      const r = runCmd('npm', ['run', s, '--silent'], cwd, timeout);
      add({ gate: `npm:${s}`, status: r.code === 0 ? 'pass' : 'fail', issues: r.code === 0 ? [] : [`Script failed: npm run ${s}`] });
    }
  }
  // systems/native builds
  if (await fs.pathExists(path.join(cwd, 'Makefile'))) {
    const r = runCmd('make', ['build'], cwd, timeout);
    add({ gate: 'make:build', status: r.code === 0 ? 'pass' : 'fail', issues: r.code === 0 ? [] : ['Make build failed.'] });
  } else if (await fs.pathExists(path.join(cwd, 'CMakeLists.txt'))) {
    const r = runCmd('sh', ['-lc', 'cmake -S . -B build && cmake --build build'], cwd, Math.max(timeout,300000));
    add({ gate: 'cmake:build', status: r.code === 0 ? 'pass' : 'fail', issues: r.code === 0 ? [] : ['CMake build failed.'] });
  }
  if (await fs.pathExists(path.join(cwd, 'Cargo.toml'))) {
    const r = runCmd('cargo', ['check'], cwd, Math.max(timeout,300000));
    add({ gate: 'cargo:check', status: r.code === 0 ? 'pass' : 'fail', issues: r.code === 0 ? [] : ['cargo check failed.'] });
  }

  const issues = results.flatMap(r => r.issues || []);
  const warnings = results.filter(r => r.status === 'warn' || r.status === 'skipped').flatMap(r => r.reason ? [`${r.gate}: ${r.reason}`] : (r.issues || []));
  const failed = results.filter(r => r.status === 'fail');
  return { ok: failed.length === 0, level, policy: { config: '.vibe-backbone/gates.json', disabled: [...disabled] }, results, issues, warnings, summary: failed.length ? `${failed.length} gate(s) failed.` : 'Quality gates passed.' };
}
