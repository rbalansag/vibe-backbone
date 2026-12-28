import { readFile } from 'node:fs/promises';
import { CliError } from './lib/errors.js';

const HELP = `vibe-backbone (vb) — secure project setup for non-developers and vibe-coders

Do it now:
  vb start                     Check and fix project automatically
  vb run                       Run your project
  vb stop                      Stop background workers
  vb fix                       Apply safe fixes
  vb adopt                     Add VibeBackbone to an existing project
  vb new [name]                Create a new project
  vb save                      Save your work to GitHub
  vb tools                     See/install tools needed for this project

All commands:
  vibe-backbone start [--dry-run] [--json]
  vibe-backbone run [--once] [--json]
  vibe-backbone fix [--dry-run] [--json]
  vibe-backbone adopt [--dry-run] [--json]
  vibe-backbone init [name] [options]
  vibe-backbone save [--message "..."]
  vibe-backbone sync [--force] [--dry-run] [--json]
  vibe-backbone check [--ci] [--json]
  vibe-backbone doctor [--fix] [--json]
  vibe-backbone status [--json]
  vibe-backbone update [--json]
  vibe-backbone map "<question>" [--json]
  vibe-backbone index [--json]
  vibe-backbone skills [sync|list] [--json]
  vibe-backbone dev [--once] [--json]
  vibe-backbone quality [--json]
  vibe-backbone build [--background] [--json]
  vibe-backbone stop [--json]
  vibe-backbone tools [--install] [--gates] [--json]
  vibe-backbone release-note
  vibe-backbone deploy
  vibe-backbone stacks [--json]
  vibe-backbone help [--json]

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
    case 'start': {
      const { start } = await import('./commands/start.js');
      return start(rest);
    }
    case 'run': {
      const { run: runCmd } = await import('./commands/run.js');
      return runCmd(rest);
    }
    case 'adopt': {
      const { adopt } = await import('./commands/adopt.js');
      return adopt(rest);
    }
    case 'fix': {
      const { fix } = await import('./commands/fix.js');
      return fix(rest);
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
    case 'tools': {
      const { tools } = await import('./commands/tools.js');
      return tools(rest);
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
    case 'stop': {
      const { stop } = await import('./commands/stop.js');
      return stop(rest);
    }
    case 'save':
    case 'github': {
      const { save } = await import('./commands/save.js');
      return save(rest);
    }
    case 'help': {
      const { help } = await import('./commands/help.js');
      return help(rest);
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
