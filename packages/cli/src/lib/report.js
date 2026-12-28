import path from 'node:path';
import fs from 'fs-extra';
import { vbPath, ensureVbDir } from './project-state.js';

function ts() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

export async function writeReport(cwd, command, data) {
  await ensureVbDir(cwd);
  const dir = vbPath(cwd, 'reports');
  await fs.ensureDir(dir);
  const file = path.join(dir, `${command}-${ts()}.json`);
  const report = { version: 1, command, createdAt: new Date().toISOString(), ...data };
  await fs.writeJson(file, report, { spaces: 2 });
  return file;
}
