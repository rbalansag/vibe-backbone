import { parseArgs } from 'node:util';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'fs-extra';
import * as p from '@clack/prompts';
import { CliError } from '../lib/errors.js';
import { wantsJson } from '../lib/output.js';
import { makeResult, emitResult } from '../lib/result.js';

const HELP = `Usage: vibe-backbone save [options]

Save your project to GitHub in plain steps (for non-developers).

Options:
  -m, --message <text>   Short note for this save (optional)
  --repo-name <name>     GitHub repo name to create if none exists
  -y, --yes              Use safe defaults and skip extra questions
  -h, --help             Show this help

This command uses git and GitHub CLI (gh). It never force-pushes.`;

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts });
  return r;
}

function must(cmd, args, opts = {}) {
  const r = run(cmd, args, opts);
  if (r.status !== 0) {
    const msg = (r.stderr || r.stdout || '').trim() || `${cmd} ${args.join(' ')} failed`;
    throw new CliError(msg);
  }
  return (r.stdout || '').trim();
}

function has(cmd) {
  const r = run('bash', ['-lc', `command -v ${cmd}`]);
  return r.status === 0;
}

function git(cwd, args) {
  return run('git', args, { cwd });
}

function gitMust(cwd, args) {
  return must('git', args, { cwd });
}

function ensureGitignore(cwd) {
  const file = path.join(cwd, '.gitignore');
  if (fs.existsSync(file)) return false;
  const content = [
    'node_modules/',
    'dist/',
    '.env',
    '.env.*',
    '.DS_Store',
    '*.log',
    ''
  ].join('\n');
  fs.writeFileSync(file, content, 'utf8');
  return true;
}

export async function save(argv) {
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: {
        message: { type: 'string', short: 'm' },
        'repo-name': { type: 'string' },
        yes: { type: 'boolean', short: 'y', default: false },
        json: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    }));
  } catch (e) {
    throw new CliError(e.message);
  }
  if (values.help) {
    console.log(HELP);
    return;
  }

  const cwd = process.cwd();
  const json = wantsJson(argv);
  const yes = !!values.yes || json;
  if (!json) p.intro('VibeBackbone — save your work to GitHub');

  if (!has('git')) {
    throw new CliError('git is not installed. Install git first, then run this command again.');
  }
  if (!has('gh')) {
    throw new CliError('GitHub CLI (gh) is not installed. Install it, then run: gh auth login');
  }

  // Check gh auth
  const auth = run('gh', ['auth', 'status'], { cwd });
  if (auth.status !== 0) {
    throw new CliError('You are not logged in to GitHub. Run this first: gh auth login');
  }

  // Ensure git repo
  const inside = git(cwd, ['rev-parse', '--is-inside-work-tree']);
  if (inside.status !== 0) {
    const ok = yes ? true : await p.confirm({ message: 'This folder is not a git project yet. Set it up now?', initialValue: true });
    if (p.isCancel(ok) || !ok) throw new CliError('Cancelled. No changes made.');
    gitMust(cwd, ['init']);
    ensureGitignore(cwd);
    gitMust(cwd, ['add', '-A']);
    const hasCommit = git(cwd, ['rev-parse', '--verify', 'HEAD']).status === 0;
    if (!hasCommit) {
      gitMust(cwd, ['commit', '-m', 'chore: first save']);
    }
    p.log.success('Git project is ready.');
  } else {
    const madeIgnore = ensureGitignore(cwd);
    if (madeIgnore) p.log.info('Added a basic .gitignore file.');
  }

  // Ensure remote
  const origin = git(cwd, ['remote', 'get-url', 'origin']);
  if (origin.status !== 0) {
    const folder = path.basename(cwd);
    let repoName = values['repo-name'];
    if (!repoName) {
      if (yes) repoName = folder;
      else {
        const answer = await p.text({ message: 'Name for your GitHub repo:', initialValue: folder, placeholder: folder });
        if (p.isCancel(answer)) throw new CliError('Cancelled. No changes made.');
        repoName = String(answer || folder).trim();
      }
    }
    const confirmMsg = `Create a private GitHub repo named "${repoName}" and connect it?`;
    const ok = yes ? true : await p.confirm({ message: confirmMsg, initialValue: true });
    if (p.isCancel(ok) || !ok) throw new CliError('Cancelled. No repo was created.');

    // Make sure there is at least one commit before creating/pushing
    const hasCommit = git(cwd, ['rev-parse', '--verify', 'HEAD']).status === 0;
    if (!hasCommit) {
      gitMust(cwd, ['add', '-A']);
      gitMust(cwd, ['commit', '-m', 'chore: first save']);
    }

    const create = run('gh', ['repo', 'create', repoName, '--private', '--source=.', '--remote=origin', '--push'], { cwd, stdio: 'inherit' });
    if (create.status !== 0) {
      throw new CliError('Could not create the GitHub repo. Check your gh login and repo name, then try again.');
    }
    const remote = git(cwd, ['remote', 'get-url', 'origin']).stdout.trim();
    const msg = remote ? `Saved to GitHub: ${remote}` : 'Saved to GitHub.';
    if (json) { await emitResult({ cwd, json: true, command: 'save', result: makeResult({ command:'save', state:'ready', summary: msg, next:[{label:'Deploy', command:'vb deploy'}] }) }); return; }
    p.outro(msg);
    return;
  }

  // Remote exists: save and push
  const status = gitMust(cwd, ['status', '--porcelain']);
  if (!status) {
    const remote = git(cwd, ['remote', 'get-url', 'origin']).stdout.trim();
    const msg = remote ? `Nothing new to save. Repo: ${remote}` : 'Nothing new to save. Your project is already up to date.';
    if (json) { await emitResult({ cwd, json: true, command: 'save', result: makeResult({ command:'save', state:'ready', summary: msg, next:[{label:'Deploy', command:'vb deploy'}] }) }); return; }
    p.outro(msg);
    return;
  }

  let note = values.message;
  if (!note && !values.yes) {
    const answer = await p.text({ message: 'Short note for this save (optional):', placeholder: 'update project' });
    if (p.isCancel(answer)) throw new CliError('Cancelled. No changes made.');
    note = String(answer || '').trim();
  }
  const message = note ? `save: ${note}` : 'save: update project';

  gitMust(cwd, ['add', '-A']);
  gitMust(cwd, ['commit', '-m', message]);

  const branch = gitMust(cwd, ['branch', '--show-current']) || 'main';
  const push = run('git', ['push', '-u', 'origin', branch], { cwd, stdio: 'inherit' });
  if (push.status !== 0) {
    throw new CliError('Saved locally, but push failed. Check your internet or GitHub access, then run "vibe-backbone save" again.');
  }

  const repoUrl = git(cwd, ['remote', 'get-url', 'origin']).stdout.trim();
  const msg = repoUrl ? `Saved to GitHub: ${repoUrl}` : 'Saved to GitHub.';
  if (json) { await emitResult({ cwd, json: true, command: 'save', result: makeResult({ command:'save', state:'ready', summary: msg, next:[{label:'Deploy', command:'vb deploy'}] }) }); return; }
  p.outro(msg);
}
