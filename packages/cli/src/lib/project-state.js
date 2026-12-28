import path from 'node:path';
import fs from 'fs-extra';

export const VB_DIR = '.vibe-backbone';
export const STATUS_FILE = 'status.json';
export const SKILLS_FILE = 'skills.json';
export const INDEX_DIR = 'index';

export function vbPath(cwd, ...parts) {
  return path.join(cwd, VB_DIR, ...parts);
}

const DEFAULT_GATES = {
  level: 'fast',
  timeoutMs: 180000,
  disable: ['zap', 'playwright', 'lighthouse', 'sbom'],
  note: 'Light default: secrets + dependency/build checks when relevant. No heavy scans. Tools install only when requested.'
};

export async function ensureVbDir(cwd) {
  await fs.ensureDir(vbPath(cwd));
  await fs.ensureDir(vbPath(cwd, INDEX_DIR));
  await fs.ensureDir(vbPath(cwd, 'logs'));
  const gates = vbPath(cwd, 'gates.json');
  if (!(await fs.pathExists(gates))) await writeJsonFile(gates, DEFAULT_GATES);
}

export async function readJsonFile(file, fallback = null) {
  try { return await fs.readJson(file); } catch { return fallback; }
}

export async function writeJsonFile(file, data) {
  await fs.ensureDir(path.dirname(file));
  await fs.writeJson(file, data, { spaces: 2 });
}

export async function writeStatus(cwd, patch) {
  const file = vbPath(cwd, STATUS_FILE);
  const current = (await readJsonFile(file)) || { version: 1, state: 'unknown', issues: [] };
  const next = { ...current, ...patch, updatedAt: new Date().toISOString() };
  await writeJsonFile(file, next);
  return next;
}

export async function readStatus(cwd) {
  return (await readJsonFile(vbPath(cwd, STATUS_FILE))) || { version: 1, state: 'unknown', issues: [] };
}
