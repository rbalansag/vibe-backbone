import { readFile } from 'node:fs/promises';
import { CliError } from './lib/errors.js';

const HELP = `vibe-backbone — secure project setup for non-developers and vibe-coders

Usage:
  vibe-backbone init [name] [options]   Scaffold a new project (interactive wizard)
  vibe-backbone save [--message "..."]  Save your work to GitHub (simple, no git knowledge needed)
  vibe-backbone sync [--force] [--dry-run]
                                   Update .cursor/rules from @rbalansag/vibe-backbone-rules
                                   without overwriting custom rules
  vibe-backbone check [--ci]            Fail if managed rules drifted or are missing
  vibe-backbone doctor                  Check if your project looks healthy
  vibe-backbone status                  Same as doctor
  vibe-backbone release-note            Create a simple release note
  vibe-backbone deploy                  Show simple steps to put your project online
  vibe-backbone stacks                  Show available stacks and options
  vibe-backbone help                    Show simple next steps
  vibe-backbone --version | --help

Run "vibe-backbone init --help" for init options.
Run "vibe-backbone save --help" for save options.`;

export async function run(argv) {
  const [command, ...rest] = argv;

  switch (command) {
    case undefined:
    case 'init': {
      const { init } = await import('./commands/init.js');
      return init(rest);
    }
    case 'sync': {
      const { sync } = await import('./commands/sync.js');
      return sync(rest);
    }
    case 'check': {
      const { check } = await import('./commands/check.js');
      return check(rest);
    }
    case 'doctor':
    case 'status': {
      const { doctor } = await import('./commands/doctor.js');
      return doctor(rest);
    }
    case 'release-note': {
      const { releaseNote } = await import('./commands/release-note.js');
      return releaseNote(rest);
    }
    case 'deploy': {
      const { deploy } = await import('./commands/deploy.js');
      return deploy(rest);
    }
    case 'stacks': {
      const { stacks } = await import('./commands/stacks.js');
      return stacks(rest);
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
