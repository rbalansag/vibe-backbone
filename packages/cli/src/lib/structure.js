import path from 'node:path';
import fs from 'fs-extra';

const RECOMMENDED = {
  nextjs: ['src/app', 'src/features', 'src/components', 'src/lib'],
  fastapi: ['app/core', 'app/features', 'tests'],
  'node-api': ['src/routes', 'src/features', 'src/shared'],
  expo: ['src/app', 'src/features', 'src/components'],
};

export async function checkStructure(cwd, stack) {
  const rec = RECOMMENDED[stack];
  if (!rec) return { stack, recommended: [], missing: [], note: 'No structure preset for this stack yet.' };
  const missing = [];
  for (const dir of rec) {
    if (!(await fs.pathExists(path.join(cwd, dir)))) missing.push(dir);
  }
  return { stack, recommended: rec, missing, note: missing.length ? 'Recommended folders missing (not auto-created for existing projects).' : 'Structure looks aligned.' };
}
