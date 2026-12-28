import path from 'node:path';
import fs from 'fs-extra';
import { parseArgs } from 'node:util';
import { execa } from 'execa';
import { CliError } from '../lib/errors.js';
import { wantsJson } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';
import { loadConfig } from '../lib/config.js';
import { loadRulesPackage, syncRules } from '../lib/rules.js';

const HELP = `Usage: vibe-backbone update [--no-install] [--no-sync]

Update VibeBackbone packages in this project and refresh VIBEBACKBONE.md.`;

async function getCliVersion() {
  const pkg = JSON.parse(await fs.readFile(new URL('../../package.json', import.meta.url), 'utf8'));
  return pkg.version;
}

function bumpDeps(obj, version) {
  if (!obj) return false;
  let changed = false;
  for (const name of Object.keys(obj)) {
    if (name.startsWith('@rbalansag/vibe-backbone-')) {
      const next = `^${version}`;
      if (obj[name] !== next) { obj[name] = next; changed = true; }
    }
  }
  return changed;
}

export async function update(argv) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: { help: { type: 'boolean', short: 'h' }, 'no-install': { type: 'boolean' }, 'no-sync': { type: 'boolean' }, json: { type: 'boolean' } } }));
  } catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log(HELP); return; }

  const cwd = process.cwd();
  const version = await getCliVersion();
  const pkgPath = path.join(cwd, 'package.json');
  let changed = false;

  if (await fs.pathExists(pkgPath)) {
    const pkg = await fs.readJson(pkgPath);
    const a = bumpDeps(pkg.dependencies, version);
    const b = bumpDeps(pkg.devDependencies, version);
    changed = a || b;
    if (changed) {
      await fs.writeJson(pkgPath, pkg, { spaces: 2 });
      console.log(`Updated @rbalansag/vibe-backbone-* versions to ^${version} in package.json.`);
    } else {
      console.log(`Package versions already set to ^${version} (or no VibeBackbone packages found).`);
    }

    if (changed && !values['no-install']) {
      try {
        console.log('Installing updated packages...');
        await execa('npm', ['install'], { cwd, stdio: 'inherit' });
      } catch {
        console.log('Could not run npm install automatically. Run it yourself, then run: vb fix');
      }
    }
  } else {
    console.log('No package.json found. Skipping package version update.');
  }

  if (!values['no-sync']) {
    try {
      const config = await loadConfig(cwd);
      const pkg = await loadRulesPackage(cwd);
      const r = await syncRules({ cwd, config, pkg, force: false });
      if (r.updated.length || r.added.length) console.log('VIBEBACKBONE.md updated.');
      else if (r.unchanged.length) console.log('VIBEBACKBONE.md is already up to date.');
      else if (r.skipped.length) console.log('VIBEBACKBONE.md has local changes. Run `vb fix --force` if you want to replace it.');
    } catch (e) {
      console.log(`Could not sync guardrails: ${e.message}`);
    }
  }

  const result = makeResult({ command: 'update', state: 'ready', summary: 'Update done.', next: [{ label: 'Check project', command: 'vb check' }] });
  if (wantsJson(argv)) await emitResult({ cwd, json: true, command: 'update', result });
  else console.log('Update done.');
}
