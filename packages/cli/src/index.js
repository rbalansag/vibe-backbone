import { readFile } from 'node:fs/promises';
import { CliError } from './lib/errors.js';

const HELP = `vibe-backbone (vb) — secure project setup for non-developers and vibe-coders

Easy commands:
  vb new [name]                Create a new project (same as init)
  vb save                      Save your work to GitHub
  vb check                     Check your project
  vb fix                       Update guardrails (same as sync)
  vb up                        Update VibeBackbone in this project
  vb stacks                    See available stacks and options
  vb deploy                    Show how to put your project online
  vb help                      Show simple next steps

All commands:
  vibe-backbone init [name] [options]   Scaffold a new project (interactive wizard)
  vibe-backbone save [--message "..."]  Save your work to GitHub
  vibe-backbone sync [--force] [--dry-run]  Update VIBEBACKBONE.md guardrails
  vibe-backbone check [--ci]            Check guardrails/env
  vibe-backbone doctor                  Check project health
  vibe-backbone status                  Same as doctor
  vibe-backbone update                  Update VibeBackbone packages + sync guardrails
  vibe-backbone map "<question>"        Find relevant files fast (for agents)
  vibe-backbone index                   Build/rebuild project lookup index
  vibe-backbone skills [sync|list]      Install/show project skills preset
  vibe-backbone dev [--once]            Run app + watcher/index (agent-first)
  vibe-backbone quality [--json]        Run quick quality/security checks
  vibe-backbone build [--background]    Build for production
  vibe-backbone release-note            Create a version note
  vibe-backbone deploy                  Deploy guide
  vibe-backbone stacks                  Show stacks/options
  vibe-backbone help                    Show simple next steps
  vibe-backbone --version | --help

Run "vibe-backbone init --help" for init options.`;

export async function run(argv) {
  const [command, ...rest] = argv;

  switch (command) {
    case undefined:
    case 'init':
    case 'new': {
      const { init } = await import('./commands/init.js');
      return init(rest);
    }
    case 'sync':
    case 'fix': {
      const { sync } = await import('./commands/sync.js');
      return sync(rest);
    }
    case 'check': {
      const { check } = await import('./commands/check.js');
      return check(rest);
    }
    case 'doctor':
    case 'go': {
      const { doctor } = await import('./commands/doctor.js');
      return doctor(rest);
    }
    case 'status': {
      const { status } = await import('./commands/status.js');
      return status(rest);
    }
    case 'release-note': {
      const { releaseNote } = await import('./commands/release-note.js');
      return releaseNote(rest);
    }
    case 'deploy': {
      const { deploy } = await import('./commands/deploy.js');
      return deploy(rest);
    }
    case 'update':
    case 'up': {
      const { update } = await import('./commands/update.js');
      return update(rest);
    }
    case 'stacks': {
      const { stacks } = await import('./commands/stacks.js');
      return stacks(rest);
    }
    case 'map': {
      const { map } = await import('./commands/map.js');
      return map(rest);
    }
    case 'index': {
      const { indexProject } = await import('./commands/index-project.js');
      return indexProject(rest);
    }
    case 'skills': {
      const { skills } = await import('./commands/skills.js');
      return skills(rest);
    }
    case 'dev': {
      const { dev } = await import('./commands/dev.js');
      return dev(rest);
    }
    case 'quality': {
      const { quality } = await import('./commands/quality.js');
      return quality(rest);
    }
    case 'build': {
      const { build } = await import('./commands/build.js');
      return build(rest);
    }
    case 'save':
    case 'github': {
      const { save } = await import('./commands/save.js');
      return save(rest);
    }
    case 'help': {
      const { help } = await import('./commands/help.js');
      return help();
    }
    case '-h':
    case '--help':
      console.log(HELP);
      return;
    case '-v':
    case '--version': {
      const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
      console.log(pkg.version);
      return;
    }
    default:
      throw new CliError(`Unknown command "${command}".\n\n${HELP}`);
  }
}
