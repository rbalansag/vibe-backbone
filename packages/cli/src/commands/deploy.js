import path from 'node:path';
import fs from 'fs-extra';
import { parseArgs } from 'node:util';
import { CliError } from '../lib/errors.js';
import { wantsJson } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';

const HELP = `Usage: vibe-backbone deploy

Show simple next steps for putting your project online.`;

export async function deploy(argv) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: { help: { type: 'boolean', short: 'h' }, json: { type: 'boolean' } } }));
  } catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log(HELP); return; }

  const cwd = process.cwd();
  const has = async (f) => fs.pathExists(path.join(cwd, f));
  const pkg = (await has('package.json')) ? await fs.readJson(path.join(cwd, 'package.json')).catch(() => ({})) : {};
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };

  let target = 'your project';
  let steps = [];

  if (deps.next) {
    target = 'Next.js web app';
    steps = [
      '1. Save your project to GitHub: npx @rbalansag/vibe-backbone-cli save',
      '2. Go to https://vercel.com and sign in with GitHub.',
      '3. Import your GitHub repo and click Deploy.',
      '4. Add any .env values in Vercel project settings.',
    ];
  } else if (deps.nuxt) {
    target = 'Nuxt web app';
    steps = [
      '1. Save your project to GitHub: npx @rbalansag/vibe-backbone-cli save',
      '2. Go to https://vercel.com or https://netlify.com and sign in with GitHub.',
      '3. Import your GitHub repo and deploy.',
      '4. Add any .env values in the hosting settings.',
    ];
  } else if (await has('public/index.html') && !await has('package.json')) {
    target = 'static website';
    steps = [
      '1. Save your project to GitHub: npx @rbalansag/vibe-backbone-cli save',
      '2. Go to https://netlify.com or https://pages.github.com.',
      '3. For Netlify: import the repo and set publish folder to "public".',
      '4. For GitHub Pages: enable Pages in repo settings.',
    ];
  } else if (deps.expo) {
    target = 'Expo mobile app';
    steps = [
      '1. Save your project to GitHub: npx @rbalansag/vibe-backbone-cli save',
      '2. Create an Expo account: https://expo.dev',
      '3. Run: npx expo login',
      '4. Run: npx eas build (for app store builds) or share with Expo Go.',
    ];
  } else if (await has('requirements.txt')) {
    const req = await fs.readFile(path.join(cwd, 'requirements.txt'), 'utf8').catch(() => '');
    const isFastApi = req.includes('fastapi') || await has('app/main.py') && (await fs.readFile(path.join(cwd, 'app/main.py'), 'utf8').catch(() => '')).includes('FastAPI');
    const isGame = req.includes('pygame') || await has('game/main.py');
    if (isGame) {
      target = 'Python game project';
      steps = [
        '1. Save your project to GitHub: npx @rbalansag/vibe-backbone-cli save',
        '2. Run locally: python -m game.main',
        '3. When ready to share, package with PyInstaller (optional).',
        '4. If you need video/audio export, install ffmpeg on the system.',
      ];
    } else {
      target = isFastApi ? 'FastAPI project' : 'Python project';
      steps = [
        '1. Save your project to GitHub: npx @rbalansag/vibe-backbone-cli save',
        '2. Use a Python host (Render, Railway, Fly.io).',
        isFastApi
          ? '3. Set the start command: uvicorn app.main:app --host 0.0.0.0 --port $PORT'
          : '3. Set the start command: python -m app.main',
        '4. Add your .env values in the host settings.',
      ];
    }
  } else if (await has('go.mod')) {
    target = 'Go project';
    steps = [
      '1. Save your project to GitHub: npx @rbalansag/vibe-backbone-cli save',
      '2. Use a host that supports Go (Render, Railway, Fly.io).',
      '3. Set build/start command: go run ./cmd/server (or build a binary).',
      '4. Add your .env values in the host settings.',
    ];
  } else if (await has('Cargo.toml')) {
    target = 'Rust project';
    steps = [
      '1. Save your project to GitHub: npx @rbalansag/vibe-backbone-cli save',
      '2. Use a host that supports Rust (Render, Railway, Fly.io).',
      '3. Build/start with: cargo run (or build a release binary).',
      '4. Add your .env values in the host settings.',
    ];
  } else if (deps.typescript || await has('tsconfig.json')) {
    const indexTs = await fs.readFile(path.join(cwd, 'src/index.ts'), 'utf8').catch(() => '');
    const isServer = indexTs.includes('createServer') || indexTs.includes('listen(');
    target = isServer ? 'Node.js API project' : 'Node.js script project';
    steps = [
      '1. Save your project to GitHub: npx @rbalansag/vibe-backbone-cli save',
      '2. Use a Node host (Render, Railway, Fly.io) or run it as a worker/cron job.',
      isServer
        ? '3. Build/start with your package.json scripts (npm run build && npm run start).'
        : '3. Build/start with: npm run build && npm run start (or run as a scheduled worker).',
      '4. Add your .env values in the host settings.',
    ];
  } else if (await has('pubspec.yaml')) {
    target = 'Flutter app';
    steps = [
      '1. Save your project to GitHub: npx @rbalansag/vibe-backbone-cli save',
      '2. For web: run flutter build web and host the build/web folder.',
      '3. For mobile: use App Store / Play Store release steps.',
      '4. Add your config values before building.',
    ];
  } else {
    steps = [
      '1. Save your project to GitHub: npx @rbalansag/vibe-backbone-cli save',
      '2. Pick a host that supports your project type.',
      '3. Add your .env values in the host settings.',
    ];
  }

  const result = makeResult({ command: 'deploy', state: 'ready', summary: `Deploy guide ready for ${target}.`, next: [{ label: 'Save to GitHub', command: 'vb save' }], learn: [{ title: 'Release checklist', doc: 'docs/RELEASE.md' }], target, steps });
  const text = [`Deploy guide (${target})`, '', ...steps].join('\n');
  if (wantsJson(argv)) { await emitResult({ cwd, json: true, command: 'deploy', result }); return; }
  const { printResult } = await import('../lib/output.js');
  printResult({ json: false, data: result, text });
}
