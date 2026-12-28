import { parseArgs } from 'node:util';
import fs from 'fs-extra';
import path from 'node:path';
import { loadConfig } from '../lib/config.js';
import { buildPlan, loadRulesPackage } from '../lib/rules.js';
import { CliError } from '../lib/errors.js';
import { wantsJson, printResult } from '../lib/output.js';
import { writeStatus } from '../lib/project-state.js';

const MESSAGES = {
  missing: 'is missing. Run: npx @rbalansag/vibe-backbone-cli sync',
  outdated: 'is out of date with @rbalansag/vibe-backbone-rules. Run: npx @rbalansag/vibe-backbone-cli sync',
  modified: 'was edited locally. Run sync --force to reset it, or keep your version.',
};

export async function check(argv) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: { ci: { type: 'boolean' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } }));
  } catch (e) { throw new CliError(e.message); }
  if (values.help) {
    console.log('Usage: vibe-backbone check [--ci] [--json]\n\nExits 1 if VIBEBACKBONE.md is missing or out of date. --ci emits GitHub annotations.');
    return;
  }
  const json = wantsJson(argv);
  const cwd = process.cwd();
  const config = await loadConfig(cwd);
  const pkg = await loadRulesPackage(cwd);
  const plan = await buildPlan({ cwd, config, pkg });

  const problems = [];
  for (const e of plan.entries) {
    if (e.status !== 'current') problems.push({ file: e.target, msg: `${e.target} ${MESSAGES[e.status]}` });
  }
  if (config.envValidator && !(await fs.pathExists(path.join(cwd, config.envValidator)))) {
    problems.push({ file: config.envValidator, msg: `env validator "${config.envValidator}" (from vibe-backbone.config.json) not found.` });
  }

  const ok = problems.length === 0;
  const data = { ok, command: 'check', state: ok ? 'healthy' : 'needs_fix', issues: problems.map((p) => p.msg), problems };
  await writeStatus(cwd, { state: data.state, check: { ok, issues: problems.length, checkedAt: new Date().toISOString() } }).catch(() => {});

  if (json) {
    printResult({ json: true, data });
    if (!ok) process.exitCode = 1;
    return;
  }
  if (ok) {
    console.log(`Guardrails in sync: VIBEBACKBONE.md is up to date.`);
    return;
  }
  for (const p of problems) console.error(values.ci ? `::error file=${p.file}::${p.msg}` : `✖ ${p.msg}`);
  console.error(`\n${problems.length} guardrail problem(s) found.`);
  process.exitCode = 1;
}
