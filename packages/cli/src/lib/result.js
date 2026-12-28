import { printResult } from './output.js';
import { writeReport } from './report.js';

export function makeResult({ ok = true, command, state = ok ? 'ok' : 'needs_fix', summary = '', issues = [], actions = [], artifacts = [], next = [], learn = [], ...rest }) {
  return { ok, command, state, summary, issues, actions, artifacts, next, learn, ...rest };
}

export async function emitResult({ cwd, json, command, result, text }) {
  let out = result;
  if (cwd && command) {
    try {
      const reportPath = await writeReport(cwd, command, result);
      out = { ...result, artifacts: [...(result.artifacts || []), { kind: 'report', path: reportPath }] };
    } catch {}
  }
  printResult({ json, data: out, text });
  return out;
}
