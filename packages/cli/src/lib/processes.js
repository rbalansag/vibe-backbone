import fs from 'fs-extra';
import path from 'node:path';
import { vbPath, ensureVbDir } from './project-state.js';

const PID_FILE = 'pids.json';

export async function readPids(cwd) {
  try { return await fs.readJson(vbPath(cwd, PID_FILE)); } catch { return { version: 1, workers: {} }; }
}

export async function writePids(cwd, data) {
  await ensureVbDir(cwd);
  await fs.writeJson(vbPath(cwd, PID_FILE), { version: 1, updatedAt: new Date().toISOString(), ...data }, { spaces: 2 });
}

export async function setWorkerPid(cwd, name, info) {
  const pids = await readPids(cwd);
  pids.workers = pids.workers || {};
  pids.workers[name] = { ...info, updatedAt: new Date().toISOString() };
  await writePids(cwd, pids);
  return pids;
}

export function isPidAlive(pid) {
  if (!pid) return false;
  try { process.kill(pid, 0); return true; } catch { return false; }
}

export async function stopWorkers(cwd) {
  const pids = await readPids(cwd);
  const stopped = [];
  for (const [name, info] of Object.entries(pids.workers || {})) {
    if (info.pid && isPidAlive(info.pid)) {
      try { process.kill(info.pid, 'SIGTERM'); stopped.push({ name, pid: info.pid, status: 'stopped' }); }
      catch (e) { stopped.push({ name, pid: info.pid, status: 'failed', error: e.message }); }
    } else {
      stopped.push({ name, pid: info.pid, status: 'not_running' });
    }
  }
  await writePids(cwd, { workers: {} });
  return stopped;
}
