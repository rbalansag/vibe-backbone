import path from 'node:path';
import fs from 'fs-extra';
import { spawnSync } from 'node:child_process';

export function pythonPaths(cwd) {
  const venv = path.join(cwd, '.venv');
  const bin = process.platform === 'win32' ? path.join(venv, 'Scripts') : path.join(venv, 'bin');
  return { venv, python: path.join(bin, 'python'), pip: path.join(bin, 'pip'), uvicorn: path.join(bin, 'uvicorn') };
}

export async function ensurePythonSetup(cwd, { noSetup = false, log = () => {} } = {}) {
  if (noSetup) return { ok: true, skipped: true };
  const hasReq = await fs.pathExists(path.join(cwd, 'requirements.txt'));
  const hasPy = hasReq || await fs.pathExists(path.join(cwd, 'pyproject.toml'));
  if (!hasPy) return { ok: true, skipped: true, reason: 'not-python' };
  const p = pythonPaths(cwd);
  if (!(await fs.pathExists(p.python))) {
    log('Creating Python virtual environment (.venv)...');
    const r = spawnSync('python3', ['-m', 'venv', '.venv'], { cwd, stdio: 'inherit' });
    if (r.status !== 0) return { ok: false, state: 'blocked', message: 'Could not create .venv. Install Python 3 and try: python3 -m venv .venv' };
  }
  if (hasReq) {
    const stamp = path.join(cwd, '.venv', '.vibe-backbone-requirements.stamp');
    const req = await fs.readFile(path.join(cwd, 'requirements.txt'), 'utf8');
    const prev = await fs.readFile(stamp, 'utf8').catch(() => '');
    if (prev !== req) {
      log('Installing Python dependencies...');
      const r = spawnSync(p.pip, ['install', '-r', 'requirements.txt'], { cwd, stdio: 'inherit' });
      if (r.status !== 0) return { ok: false, state: 'blocked', message: 'Could not install Python dependencies. Check requirements.txt and internet access.' };
      await fs.outputFile(stamp, req);
    }
  }
  return { ok: true, ...p };
}
