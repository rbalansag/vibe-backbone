import { runGates } from './gates.js';

export async function quickQualityCheck(cwd, { full = false } = {}) {
  const out = await runGates(cwd, { level: full ? 'ready' : 'fast' });
  return { ok: out.ok, issues: out.issues, warnings: out.warnings, gates: out.results };
}
