import { parseArgs } from 'node:util';
import path from 'node:path';
import fs from 'fs-extra';
import { spawn, execSync } from 'node:child_process';
import { CliError } from '../lib/errors.js';
import { wantsJson, printResult } from '../lib/output.js';
import { writeStatus, vbPath, ensureVbDir } from '../lib/project-state.js';

function detectBuild(cwd) {
  const pkgPath = path.join(cwd, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = fs.readJsonSync(pkgPath);
    const s = pkg.scripts || {};
    if (s.build) return { cmd: 'npm', args: ['run', 'build'], name: 'npm run build' };
  }
  if (fs.existsSync(path.join(cwd, 'go.mod'))) return { cmd: 'go', args: ['build', './...'], name: 'go build ./...' };
  if (fs.existsSync(path.join(cwd, 'Cargo.toml'))) return { cmd: 'cargo', args: ['build', '--release'], name: 'cargo build --release' };
  if (fs.existsSync(path.join(cwd, 'Makefile')) && fs.existsSync(path.join(cwd, 'src/main.c'))) return { cmd: 'make', args: ['build'], name: 'make build' };
  if (fs.existsSync(path.join(cwd, 'CMakeLists.txt'))) return { cmd: 'sh', args: ['-lc', 'cmake -S . -B build && cmake --build build'], name: 'cmake build' };
  if (fs.existsSync(path.join(cwd, 'src/top.v'))) return { cmd: 'make', args: ['sim'], name: 'make sim' };
  return null;
}

export async function build(argv) {
  let values;
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, background: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })); }
  catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log('Usage: vibe-backbone build [--background] [--json]\n\nBuild project for production.'); return; }
  const cwd = process.cwd();
  const run = detectBuild(cwd);
  if (!run) { const data = { ok: false, command: 'build', state: 'no_build', summary: 'No build command detected.', next: [{ label: 'Check setup', command: 'vb doctor' }] }; printResult({ json: wantsJson(argv), data, text: data.summary }); process.exitCode = 1; return; }
  await ensureVbDir(cwd);
  const logFile = vbPath(cwd, 'logs', 'build.log');
  await writeStatus(cwd, { state: 'building', build: { status: 'building', command: run.name, startedAt: new Date().toISOString() } });
  if (values.background) {
    const out = fs.openSync(logFile, 'a');
    const child = spawn(run.cmd, run.args, { cwd, detached: true, stdio: ['ignore', out, out], env: process.env });
    child.unref();
    const data = { ok: true, command: 'build', state: 'building', background: true, pid: child.pid, log: logFile, run: run.name, next: [{ label: 'Check status', command: 'vb status' }] };
    printResult({ json: wantsJson(argv), data, text: `Build started in background (${run.name}).` });
    return;
  }
  try {
    execSync([run.cmd, ...run.args].join(' '), { cwd, stdio: 'inherit', env: process.env });
    const data = { ok: true, command: 'build', state: 'ready', run: run.name, finishedAt: new Date().toISOString(), next: [{ label: 'Deploy', command: 'vb deploy' }, { label: 'Save to GitHub', command: 'vb save' }] };
    await writeStatus(cwd, { state: 'ready', build: { status: 'ready', command: run.name, finishedAt: data.finishedAt } });
    printResult({ json: wantsJson(argv), data, text: `Build ready (${run.name}).` });
  } catch (e) {
    await writeStatus(cwd, { state: 'build_failed', build: { status: 'failed', command: run.name, finishedAt: new Date().toISOString() } });
    const data = { ok: false, command: 'build', state: 'build_failed', run: run.name, next: [{ label: 'Fix issues', command: 'vb fix' }, { label: 'Check details', command: 'vb doctor' }] };
    printResult({ json: wantsJson(argv), data, text: `Build failed (${run.name}).` });
    process.exitCode = 1;
  }
}
