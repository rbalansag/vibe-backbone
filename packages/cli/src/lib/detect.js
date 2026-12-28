import path from 'node:path';
import fs from 'fs-extra';

export async function detectStack(cwd) {
  const has = async (p) => fs.pathExists(path.join(cwd, p));
  const readJson = async (p) => { try { return await fs.readJson(path.join(cwd, p)); } catch { return null; } };
  const pkg = await readJson('package.json');
  const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
  const scripts = pkg?.scripts || {};

  if (deps.next || await has('next.config.js') || await has('next.config.ts') || await has('next.config.mjs')) return { platform: 'web', stack: 'nextjs', confidence: 'high' };
  if (deps.nuxt || await has('nuxt.config.ts') || await has('nuxt.config.js')) return { platform: 'web', stack: 'nuxt', confidence: 'high' };
  if (await has('pubspec.yaml')) return { platform: 'mobile', stack: 'flutter', confidence: 'high' };
  if (deps.expo || deps['react-native']) return { platform: 'mobile', stack: 'expo', confidence: 'high' };
  if (await has('project.godot')) return { platform: 'game', stack: 'godot', confidence: 'high' };
  if (await has('requirements.txt') || await has('pyproject.toml')) {
    const req = await fs.readFile(path.join(cwd, 'requirements.txt'), 'utf8').catch(() => '');
    const pyproj = await fs.readFile(path.join(cwd, 'pyproject.toml'), 'utf8').catch(() => '');
    const txt = req + '\n' + pyproj;
    if (/fastapi/i.test(txt)) return { platform: 'backend', stack: 'fastapi', confidence: 'high' };
    if (/pygame/i.test(txt)) return { platform: 'game', stack: 'pygame', confidence: 'medium' };
    return { platform: 'backend', stack: 'python-script', confidence: 'medium' };
  }
  if (await has('go.mod')) return { platform: 'backend', stack: 'go', confidence: 'high' };
  if (await has('Cargo.toml')) return { platform: 'backend', stack: 'rust-axum', confidence: 'medium' };
  if (pkg) {
    if (deps.express || deps.fastify || deps.hono || deps.koa) return { platform: 'backend', stack: 'node-api', confidence: 'medium' };
    if (scripts.dev?.includes('vite') || deps.vite) return { platform: 'web', stack: 'nextjs', confidence: 'low' };
    return { platform: 'backend', stack: 'node-script', confidence: 'low' };
  }
  if (await has('public/index.html') || await has('index.html')) return { platform: 'web', stack: 'static-site', confidence: 'medium' };
  return { platform: 'web', stack: 'nextjs', confidence: 'low' };
}
