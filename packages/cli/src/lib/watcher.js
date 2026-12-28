import fs from 'node:fs';
import path from 'node:path';

const IGNORE = ['node_modules', '.git', '.vibe-backbone', 'dist', 'build', '.next', '.nuxt', '.venv', 'venv', '__pycache__'];

export function watchProject(cwd, onChange) {
  let timer = null;
  const pending = new Set();
  const handler = (event, filename) => {
    if (!filename) return;
    const rel = String(filename).split(path.sep).join('/');
    if (IGNORE.some((x) => rel.includes(x))) return;
    pending.add(rel);
    clearTimeout(timer);
    timer = setTimeout(() => {
      const files = [...pending];
      pending.clear();
      onChange(files).catch(() => {});
    }, 300);
  };
  try {
    const watcher = fs.watch(cwd, { recursive: true }, handler);
    return () => { clearTimeout(timer); watcher.close(); };
  } catch {
    return () => clearTimeout(timer);
  }
}
