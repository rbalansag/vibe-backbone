import path from 'node:path';
import { parseArgs } from 'node:util';
import fs from 'fs-extra';
import * as p from '@clack/prompts';
import { execa } from 'execa';
import { wantsJson } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';
import { CliError } from '../lib/errors.js';
import { writeConfig } from '../lib/config.js';
import { loadRulesPackage, syncRules } from '../lib/rules.js';
import { buildIndex } from '../lib/indexer.js';
import { syncSkills } from '../lib/skills.js';
import { ensureVbDir, writeStatus } from '../lib/project-state.js';
import { recommendSetup } from '../lib/recommend.js';
import {
  PLATFORMS,
  STACKS,
  ARCHITECTURES,
  DESIGN,
  DOMAINS,
  GITIGNORE_BASE,
  GITIGNORE_BY_STACK,
} from '../templates/layouts.js';
import { renderTemplate, DOCKER_COMPOSE } from '../templates/render.js';

const NAME_RE = /^[a-z0-9][a-z0-9-_]*$/i;

const HELP = `Usage: vibe-backbone init [name] [options]

Runs the interactive wizard. Any option below skips its prompt.

  --describe "<idea>"        plain-language idea used to recommend a setup
  --platform <${Object.keys(PLATFORMS).join('|')}>
  --stack <${Object.keys(STACKS).join('|')}>
  --arch <${Object.keys(ARCHITECTURES).join('|')}>
  --design <value>           depends on platform (e.g. tailwind-shadcn, material3, custom)
  --domain <${Object.keys(DOMAINS).join('|')}>
  --docker | --no-docker     include docker-compose.yml (Postgres + Redis)
  --telemetry | --no-telemetry
  --git | --no-git           run "git init"
  -y, --yes                  accept defaults for anything not given
  --force                    allow a non-empty target directory`;

function cancelled() {
  ui.cancel('Cancelled.');
  process.exit(0);
}

/** Use the flag value if given (validated), the default under --yes, otherwise prompt. */
async function resolve({ flag, valid, yes, fallback, prompt, label }) {
  if (flag !== undefined) {
    if (!valid.includes(flag)) throw new CliError(`Invalid ${label} "${flag}". Expected one of: ${valid.join(', ')}`);
    return flag;
  }
  if (yes) return fallback;
  const answer = await prompt();
  if (ui.isCancel(answer)) cancelled();
  return answer;
}

function parse(argv) {
  try {
    return parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        name: { type: 'string' },
        describe: { type: 'string' },
        platform: { type: 'string' },
        stack: { type: 'string' },
        arch: { type: 'string' },
        design: { type: 'string' },
        domain: { type: 'string' },
        docker: { type: 'boolean' },
        'no-docker': { type: 'boolean' },
        telemetry: { type: 'boolean' },
        'no-telemetry': { type: 'boolean' },
        git: { type: 'boolean' },
        'no-git': { type: 'boolean' },
        yes: { type: 'boolean', short: 'y' },
        force: { type: 'boolean' },
        json: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (e) {
    throw new CliError(e.message);
  }
}

const tri = (on, off) => (on ? true : off ? false : undefined);

async function askBool({ flag, yes, fallback, message }) {
  if (flag !== undefined) return flag;
  if (yes) return fallback;
  const answer = await p.confirm({ message, initialValue: fallback });
  if (ui.isCancel(answer)) cancelled();
  return answer;
}

export async function init(argv) {
  const { values, positionals } = parse(argv);
  if (values.help) {
    console.log(HELP);
    return;
  }
  const json = wantsJson(argv);
  const yes = Boolean(values.yes) || json;
  const ui = json ? { intro(){}, outro(){}, note(){}, cancel(){}, spinner:()=>({start(){},stop(){}}), log:{info(){},warn(){},error(){}}, isCancel:()=>false, text:async()=>{throw new Error('Interactive input required. Use --yes and flags.');}, select:async()=>{throw new Error('Interactive input required. Use --yes and flags.');}, confirm:async()=>true } : p;

  ui.intro('🚀 VibeBackbone — secure project setup');

  // Step 0: name
  let name = positionals[0] ?? values.name;
  if (name === undefined) {
    if (yes) throw new CliError('A project name is required with --yes.');
    name = await ui.text({
      message: 'Project name',
      placeholder: 'my-app',
      validate: (v) => (NAME_RE.test(v ?? '') ? undefined : 'Use letters, numbers, "-" or "_" (start with a letter or number).'),
    });
    if (ui.isCancel(name)) cancelled();
  }
  if (!NAME_RE.test(name)) throw new CliError(`Invalid project name "${name}". Use letters, numbers, "-" or "_".`);

  // Step 1: describe what you want (plain language) -> recommendation
  let recommended = null;
  const canRecommend = !values.platform && !values.stack;
  if (canRecommend) {
    let idea = values.describe;
    if (!idea && !yes) {
      const answer = await ui.text({
        message: 'What do you want to build? (plain language)',
        placeholder: 'Example: a mobile app for booking appointments',
      });
      if (ui.isCancel(answer)) cancelled();
      idea = String(answer || '');
    }
    if (String(idea || '').trim()) {
      recommended = recommendSetup(String(idea));
      const summary = [
        `Recommended setup: ${PLATFORMS[recommended.platform].label} / ${STACKS[recommended.stack].label}`,
        `Structure: ${ARCHITECTURES[recommended.arch].label}`,
        `Design: ${(DESIGN[recommended.platform].find((d) => d.value === recommended.design) || {}).label || recommended.design}`,
        `Why: ${recommended.reason}`,
      ].join('\n');
      if (!yes) {
        ui.note(summary, 'Best setup for this project');
        const useIt = await ui.confirm({ message: 'Use this setup?', initialValue: true });
        if (ui.isCancel(useIt)) cancelled();
        if (!useIt) recommended = null;
      } else {
        ui.log.info(summary);
      }
    }
  }

  // Step 2: platform (or use recommendation)
  const platform = await resolve({
    flag: values.platform,
    valid: Object.keys(PLATFORMS),
    yes,
    fallback: recommended?.platform || 'web',
    label: 'platform',
    prompt: () =>
      ui.select({
        message: 'Target platform',
        options: Object.entries(PLATFORMS).map(([value, { label }]) => ({ value, label })),
      }),
  });

  // Step 2: framework / language / engine (branches on platform)
  const stackChoices = PLATFORMS[platform].stacks;
  const stackId = await resolve({
    flag: values.stack,
    valid: stackChoices,
    yes,
    fallback: recommended?.stack && stackChoices.includes(recommended.stack) ? recommended.stack : stackChoices[0],
    label: `stack for platform "${platform}"`,
    prompt: () =>
      ui.select({
        message: 'Framework / language / engine',
        options: stackChoices.map((value) => ({ value, label: STACKS[value].label })),
      }),
  });

  // Step 3: folder architecture
  const arch = await resolve({
    flag: values.arch,
    valid: Object.keys(ARCHITECTURES),
    yes,
    fallback: recommended?.arch || 'layered',
    label: 'architecture',
    prompt: () =>
      ui.select({
        message: 'Folder architecture',
        options: Object.entries(ARCHITECTURES).map(([value, { label }]) => ({ value, label })),
      }),
  });

  // Step 4: design system & UI
  const designChoices = DESIGN[platform];
  const design = await resolve({
    flag: values.design,
    valid: designChoices.map((d) => d.value),
    yes,
    fallback: recommended?.design && designChoices.find((d) => d.value === recommended.design) ? recommended.design : designChoices[0].value,
    label: 'design system',
    prompt: () => ui.select({ message: 'Design system & UI', options: designChoices }),
  });

  // Step 5: domain overlay
  const domain = await resolve({
    flag: values.domain,
    valid: Object.keys(DOMAINS),
    yes,
    fallback: 'none',
    label: 'domain overlay',
    prompt: () =>
      ui.select({
        message: 'Domain overlay',
        options: Object.entries(DOMAINS).map(([value, label]) => ({ value, label })),
      }),
  });

  // Step 6: telemetry & docker (+ git)
  const telemetry = await askBool({ flag: tri(values.telemetry, values['no-telemetry']), yes, fallback: true, message: 'Scaffold a telemetry module (event schema + offline queue)?' });
  const docker = await askBool({ flag: tri(values.docker, values['no-docker']), yes, fallback: platform === 'backend' || platform === 'web', message: 'Add docker-compose.yml (Postgres + Redis)?' });
  const git = await askBool({ flag: tri(values.git, values['no-git']), yes, fallback: true, message: 'Initialize a git repository?' });

  const target = path.resolve(process.cwd(), name);
  if ((await fs.pathExists(target)) && (await fs.readdir(target)).length > 0 && !values.force) {
    if (yes) throw new CliError(`Directory "${name}" is not empty. Use --force to continue.`);
    const ok = await ui.confirm({ message: `Directory "${name}" is not empty. Continue and keep existing files?`, initialValue: false });
    if (ui.isCancel(ok) || !ok) cancelled();
  }

  const s = ui.spinner();
  s.start('Scaffolding project');
  let summary;
  try {
    summary = await generate({ target, name, platform, stackId, arch, design, domain, telemetry, docker });
    if (git) {
      try {
        await execa('git', ['init', '-q'], { cwd: target });
      } catch {
        p.log.warn('Could not run "git init" (is git installed?). Skipping.');
      }
    }
  } catch (e) {
    s.stop('Scaffolding failed');
    throw e;
  }
  s.stop(`Created ${name}/`);

  const stack = STACKS[stackId];
  const steps = [`cd ${name}`];
  if (stack.ts) steps.push('npm install');
  steps.push('npx @rbalansag/vibe-backbone-cli doctor  # check your project');
  steps.push('npx @rbalansag/vibe-backbone-cli save    # save your work to GitHub');
  if (stack.note) steps.push(stack.note);
  const result = makeResult({ command: 'init', state: 'ready', summary: `Project created: ${name}`, actions: [{ id: 'scaffold', status: 'applied', detail: `Created ${name}` }], next: [{ label: 'Start project', command: `cd ${name} && vb start` }, { label: 'Run project', command: `cd ${name} && vb run` }], learn: [{ title: 'Simple help', command: 'vb help' }], project: { name, platform, stack: stackId, arch, design, domain } });
  if (wantsJson(argv)) { await emitResult({ cwd: target, json: true, command: 'init', result }); return; }
  ui.note(steps.join('\n'), 'Next steps');
  ui.outro(`Done. VIBEBACKBONE.md created with ${summary.rules} guardrail section(s).`);
}

async function generate({ target, name, platform, stackId, arch, design, domain, telemetry, docker }) {
  const stack = STACKS[stackId];
  const archDef = ARCHITECTURES[arch];
  const dirs = new Set(stack.dirs);

  if (!stack.skipArch) {
    for (const d of archDef.dirs) dirs.add(`${stack.root}/${d}`);
  }
  if (design !== 'none' && !stack.skipArch) dirs.add(`${stack.root}/design/tokens`);
  if (telemetry && !stack.skipArch) dirs.add(`${stack.root}/telemetry`);

  await fs.ensureDir(target);
  for (const d of dirs) await fs.outputFile(path.join(target, d, '.gitkeep'), '');

  // starter files + env validator + .env.example
  const envDef = typeof stack.env === 'function' ? stack.env({ name }) : stack.env;
  const files = { ...stack.files({ name }), [envDef.path]: envDef.content };
  let envExample = stack.envExample;
  if (docker) envExample += 'REDIS_URL=redis://localhost:6379\n';
  files['.env.example'] = envExample;
  files['.gitignore'] = [...new Set([...GITIGNORE_BASE, ...(GITIGNORE_BY_STACK[stackId] ?? [])])].join('\n') + '\n';
  if (docker) files['docker-compose.yml'] = DOCKER_COMPOSE;
  for (const [rel, content] of Object.entries(files)) {
    const file = path.join(target, rel);
    if (!(await fs.pathExists(file))) await fs.outputFile(file, content);
  }

  // bootstrap .env for vibe coders (safe: never overwrite)
  const envExamplePath = path.join(target, '.env.example');
  const envPath = path.join(target, '.env');
  if ((await fs.pathExists(envExamplePath)) && !(await fs.pathExists(envPath))) {
    await fs.copy(envExamplePath, envPath);
  }

  // vibe-backbone.config.json then VIBEBACKBONE.md guardrails
  const cliPkg = JSON.parse(await fs.readFile(new URL('../../package.json', import.meta.url), 'utf8'));
  const config = {
    version: 1,
    vibeBackboneVersion: cliPkg.version,
    project: { name, platform, stack: stackId, arch, design, domain, profile: 'mvp' },
    stack: stackId,
    profile: 'mvp',
    rules: { include: ['*'], exclude: [] },
    domains: domain && domain !== 'none' ? [domain] : [],
    envValidator: (typeof stack.env === 'function' ? stack.env({ name }) : stack.env).path,
  };
  await writeConfig(target, config);
  const pkg = await loadRulesPackage(target);
  const result = await syncRules({ cwd: target, config, pkg });

  // .vibe-backbone project state + skills + index (agent-first)
  await ensureVbDir(target);
  await syncSkills(target, { stack: stackId, profile: 'mvp' });
  await buildIndex(target);
  await writeStatus(target, { state: 'ready', project: config.project });

  // AGENTS.md + llms.txt (for any coding agent)
  const tplDir = path.join(pkg.distDir, 'templates');
  for (const [tpl, out] of [['AGENTS.md.tmpl', 'AGENTS.md'], ['llms.txt.tmpl', 'llms.txt']]) {
    const tplText = await fs.readFile(path.join(tplDir, tpl), 'utf8');
    await fs.outputFile(path.join(target, out), renderTemplate(tplText, {
      name,
      platform: PLATFORMS[platform].label,
      stack: stack.label,
      lang: stack.lang,
      architecture: archDef.label,
      design: (DESIGN[platform].find((d) => d.value === design) ?? { label: design }).label,
      domain: DOMAINS[domain],
      envPath: (typeof stack.env === 'function' ? stack.env({ name }) : stack.env).path,
      configFile: 'vibe-backbone.config.json',
    }));
  }

  return { rules: result.added.length + result.updated.length + result.unchanged.length };
}
