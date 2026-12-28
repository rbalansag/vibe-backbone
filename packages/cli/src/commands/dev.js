import { parseArgs } from 'node:util';
import path from 'node:path';
import fs from 'fs-extra';
import { spawn } from 'node:child_process';
import { CliError } from '../lib/errors.js';
import { buildIndex } from '../lib/indexer.js';
import { watchProject } from '../lib/watcher.js';
import { writeStatus } from '../lib/project-state.js';
import { quickQualityCheck } from '../lib/quality.js';
import { loadConfig } from '../lib/config.js';
import { wantsJson, printResult } from '../lib/output.js';
import { ensureVbDir, vbPath } from '../lib/project-state.js';
import { setWorkerPid, readPids } from '../lib/processes.js';
import { ensurePythonSetup, pythonPaths } from '../lib/python-setup.js';
import { spawn as spawnProc } from 'node:child_process';

function detectRun(cwd, config) {
  const pkgPath = path.join(cwd, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = fs.readJsonSync(pkgPath);
      const s = pkg.scripts || {};
      if (s.dev) return { cmd: 'npm', args: ['run', 'dev'], name: 'npm run dev' };
      if (s.start) return { cmd: 'npm', args: ['run', 'start'], name: 'npm run start' };
    } catch {}
  }
  const py = pythonPaths(cwd);
  const pyBin = fs.existsSync(py.python) ? py.python : 'python3';
  const uvicorn = fs.existsSync(py.uvicorn) ? py.uvicorn : 'uvicorn';
  if (fs.existsSync(path.join(cwd, 'app/main.py'))) {
    try { const m = fs.readFileSync(path.join(cwd, 'app/main.py'), 'utf8'); if (m.includes('FastAPI')) return { cmd: uvicorn, args: ['app.main:app', '--reload'], name: 'uvicorn app.main:app --reload' }; } catch {}
    return { cmd: pyBin, args: ['-m', 'app.main'], name: `${pyBin.includes('.venv') ? '.venv python' : 'python3'} -m app.main` };
  }
  if (fs.existsSync(path.join(cwd, 'game/main.py'))) return { cmd: pyBin, args: ['-m', 'game.main'], name: `${pyBin.includes('.venv') ? '.venv python' : 'python3'} -m game.main` };
  if (fs.existsSync(path.join(cwd, 'go.mod'))) return { cmd: 'go', args: ['run', './cmd/server'], name: 'go run ./cmd/server' };
  if (fs.existsSync(path.join(cwd, 'Cargo.toml'))) return { cmd: 'cargo', args: ['run'], name: 'cargo run' };
  if (fs.existsSync(path.join(cwd, 'pubspec.yaml'))) return { cmd: 'flutter', args: ['run'], name: 'flutter run' };
  if (fs.existsSync(path.join(cwd, 'public/index.html')) && !fs.existsSync(path.join(cwd, 'package.json'))) return { cmd: 'npx', args: ['serve', 'public'], name: 'npx serve public' };
  if (fs.existsSync(path.join(cwd, 'Makefile')) && fs.existsSync(path.join(cwd, 'src/main.c'))) return { cmd: 'make', args: ['run'], name: 'make run' };
  if (fs.existsSync(path.join(cwd, 'CMakeLists.txt'))) return { cmd: 'cmake', args: ['--build', 'build'], name: 'cmake --build build (build first)' };
  if (fs.existsSync(path.join(cwd, 'Cargo.toml')) && (config?.stack === 'rust-cli')) return { cmd: 'cargo', args: ['run'], name: 'cargo run' };
  if (fs.existsSync(path.join(cwd, 'src/top.v'))) return { cmd: 'make', args: ['sim'], name: 'make sim' };
  if (config?.stack === 'godot') return null;
  return null;
}

function detectBuild(cwd) {
  const pkgPath = path.join(cwd, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try { const pkg = fs.readJsonSync(pkgPath); if (pkg.scripts?.build) return { cmd: 'npm', args: ['run', 'build'], name: 'npm run build' }; } catch {}
  }
  if (fs.existsSync(path.join(cwd, 'Cargo.toml'))) return { cmd: 'cargo', args: ['build', '--release'], name: 'cargo build --release' };
  if (fs.existsSync(path.join(cwd, 'go.mod'))) return { cmd: 'go', args: ['build', './...'], name: 'go build ./...' };
  return null;
}

export async function dev(argv) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, once: { type: 'boolean' }, 'no-app': { type: 'boolean' }, build: { type: 'boolean' }, background: { type: 'boolean' }, 'no-setup': { type: 'boolean' } } }));
  } catch (e) { throw new CliError(e.message); }
  if (values.help) {
    console.log('Usage: vibe-backbone dev [--once] [--no-app] [--build] [--background] [--no-setup] [--json]\n\nStart app + background index watcher. Agent-first.');
    return;
  }
  const cwd = process.cwd();
  const config = await loadConfig(cwd).catch(() => ({}));
  const setup = await ensurePythonSetup(cwd, { noSetup: !!values['no-setup'], log: (m) => console.log(m) });
  if (!setup.ok) {
    const data = { ok: false, command: 'dev', state: setup.state || 'blocked', summary: setup.message, next: [{ label: 'Fix and retry', command: 'vb run' }] };
    if (wantsJson(argv)) printResult({ json: true, data }); else console.error(setup.message);
    process.exitCode = 1;
    return;
  }
  const run = values['no-app'] ? null : detectRun(cwd, config);
  if (values.background) {
    await ensureVbDir(cwd);
    const logFile = vbPath(cwd, 'logs', 'dev.log');
    const out = fs.openSync(logFile, 'a');
    const child = spawn(process.execPath, [new URL('../../bin/vibe-backbone.js', import.meta.url).pathname, 'dev', ...(values['no-app'] ? ['--no-app'] : []), ...(values.build ? ['--build'] : [])], { cwd, detached: true, stdio: ['ignore', out, out], env: process.env });
    child.unref();
    await setWorkerPid(cwd, 'supervisor', { pid: child.pid, kind: 'dev', log: logFile, command: run?.name || null });
    await writeStatus(cwd, { state: 'running', mode: 'dev-background', run: run?.name || null, workers: { supervisor: { pid: child.pid, state: 'running', log: logFile } } });
    const data = { ok: true, command: 'dev', state: 'running', summary: `Dev started in background (pid ${child.pid}).`, background: true, pid: child.pid, log: logFile, run: run?.name || null, next: [{ label: 'Check status', command: 'vb status' }, { label: 'Stop', command: 'vb stop' }] };
    printResult({ json: wantsJson(argv), data, text: `Dev started in background (pid ${child.pid}). Log: ${logFile}` });
    return;
  }
  await buildIndex(cwd);
  await writeStatus(cwd, { state: 'running', mode: 'dev', run: run?.name || null, issues: [] });

  if (values.once) {
    const data = { ok: true, command: 'dev', state: 'ready', once: true, run: run?.name || null, summary: run ? `Ready to run: ${run.name}` : 'No app command detected.', next: run ? [{ label: 'Run app', command: run.name }, { label: 'Check status', command: 'vb status' }] : [{ label: 'Check setup', command: 'vb doctor' }], learn: [{ title: 'Simple help', command: 'vb help' }] };
    printResult({ json: wantsJson(argv), data, text: `Dev ready. Run: ${run?.name || 'no app command detected'}` });
    return;
  }

  let appProc = null;
  if (run) {
    appProc = spawn(run.cmd, run.args, { cwd, stdio: 'inherit', env: process.env });
    appProc.on('exit', (code) => { writeStatus(cwd, { state: 'app_exited', exitCode: code }).catch(() => {}); });
  }

  let buildRunning = false;
  const buildCmd = values.build ? detectBuild(cwd) : null;
  const stopWatch = watchProject(cwd, async (files) => {
    await buildIndex(cwd);
    const quality = await quickQualityCheck(cwd).catch(() => ({ ok: true, issues: [], warnings: [] }));
    await writeStatus(cwd, { state: quality.ok ? 'running' : 'needs_fix', mode: 'dev', workers: { app: !!run, index: true, quality: true, build: !!buildCmd }, lastChange: { files: files.slice(0, 10), at: new Date().toISOString() }, quality: { ok: quality.ok, issues: quality.issues } });
    if (buildCmd && quality.ok && !buildRunning) {
      buildRunning = true;
      await ensureVbDir(cwd);
      const logFile = vbPath(cwd, 'logs', 'build.log');
      const out = fs.openSync(logFile, 'a');
      const child = spawn(buildCmd.cmd, buildCmd.args, { cwd, detached: true, stdio: ['ignore', out, out], env: process.env });
      child.on('exit', async (code) => {
        buildRunning = false;
        await writeStatus(cwd, { build: { status: code === 0 ? 'ready' : 'failed', command: buildCmd.name, log: logFile, finishedAt: new Date().toISOString() } }).catch(() => {});
      });
      child.unref();
      await writeStatus(cwd, { build: { status: 'building', command: buildCmd.name, log: logFile, startedAt: new Date().toISOString() } }).catch(() => {});
    }
  });

  await ensureVbDir(cwd);
  await setWorkerPid(cwd, 'supervisor', { pid: process.pid, kind: 'dev', log: vbPath(cwd, 'logs', 'dev.log') });
  if (appProc?.pid) await setWorkerPid(cwd, 'app', { pid: appProc.pid, kind: 'app', command: run?.name });
  await writeStatus(cwd, { state: 'running', mode: 'dev', workers: { supervisor: { pid: process.pid, state: 'running' }, app: appProc?.pid ? { pid: appProc.pid, state: 'running', command: run?.name } : { state: 'not_started' } } });
  const runData = { ok: true, command: 'dev', state: 'running', run: run?.name || null, pid: process.pid, workers: (await readPids(cwd)).workers, next: [{ label: 'Stop', command: 'Ctrl+C (or vb stop from another terminal)' }, { label: 'Check status', command: 'vb status' }] };
  printResult({ json: wantsJson(argv), data: runData, text: `VibeBackbone dev running.${run ? ` App: ${run.name}` : ' No app command detected.'}\nWatching files for index updates. Press Ctrl+C to stop.` });

  const shutdown = async () => {
    stopWatch();
    if (appProc && !appProc.killed) appProc.kill('SIGTERM');
    await writeStatus(cwd, { state: 'stopped', mode: 'dev', workers: {} }).catch(() => {});
    try { const { writePids } = await import('../lib/processes.js'); await writePids(cwd, { workers: {} }); } catch {}
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
