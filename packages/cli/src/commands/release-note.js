import { parseArgs } from 'node:util';
import path from 'node:path';
import fs from 'fs-extra';
import * as p from '@clack/prompts';
import { CliError } from '../lib/errors.js';

const HELP = `Usage: vibe-backbone release-note

Create a simple release note (for versioning).`;

export async function releaseNote(argv) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: { help: { type: 'boolean', short: 'h' }, yes: { type: 'boolean', short: 'y' } } }));
  } catch (e) { throw new CliError(e.message); }
  if (values.help) { console.log(HELP); return; }

  const cwd = process.cwd();
  const dir = path.join(cwd, '.changeset');
  if (!(await fs.pathExists(dir))) throw new CliError('No .changeset folder found. Run this in the VibeBackbone project.');

  p.intro('VibeBackbone — release note');
  const kind = values.yes ? 'patch' : await p.select({
    message: 'What kind of change is this?',
    options: [
      { value: 'patch', label: 'Small fix' },
      { value: 'minor', label: 'New feature' },
      { value: 'major', label: 'Big breaking change' },
    ],
  });
  if (p.isCancel(kind)) throw new CliError('Cancelled.');

  const msg = values.yes ? 'Update project' : await p.text({ message: 'Describe the change in one short sentence:', placeholder: 'Add save command for GitHub' });
  if (p.isCancel(msg)) throw new CliError('Cancelled.');

  const name = `note-${Date.now()}`;
  const file = path.join(dir, `${name}.md`);
  const content = `---\n"@rbalansag/vibe-backbone-rules": ${kind}\n"@rbalansag/vibe-backbone-cli": ${kind}\n"@rbalansag/vibe-backbone-sdk": ${kind}\n---\n\n${String(msg).trim()}\n`;
  await fs.outputFile(file, content);
  p.outro(`Release note saved: .changeset/${name}.md`);
}
