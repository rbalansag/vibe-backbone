import { PLATFORMS, STACKS } from '../templates/layouts.js';
import { wantsJson, printResult } from '../lib/output.js';
import { makeResult } from '../lib/result.js';
import { BUILD_YOUR_OWN_X } from '../lib/build-your-own-x.js';
import { parseArgs } from 'node:util';

export async function stacks(argv = []) {
  let values = {};
  try { ({ values } = parseArgs({ args: argv, options: { json: { type: 'boolean' }, advanced: { type: 'boolean' }, all: { type: 'boolean' } }, allowPositionals: true })); } catch {}
  const json = wantsJson(argv);
  const showAdvanced = !!values.advanced || !!values.all;
  const items = Object.entries(PLATFORMS).map(([platform, def]) => ({ platform, label: def.label, stacks: def.stacks.map((id) => ({ id, label: STACKS[id]?.label || id, track: STACKS[id]?.track || 'simple' })) }));
  const result = makeResult({
    command: 'stacks',
    state: 'ready',
    summary: showAdvanced ? 'Stacks and advanced build-your-own-x map listed.' : 'Stacks listed.',
    items,
    advanced: showAdvanced ? BUILD_YOUR_OWN_X : undefined,
    next: [{ label: 'Create a project', command: 'vb new my-app' }],
    learn: [{ title: 'Build-your-own-x map', doc: 'docs/BUILD_YOUR_OWN_X_MAP.md' }],
  });
  if (json) { printResult({ json: true, data: result }); return; }
  console.log('VibeBackbone stacks (MVP / Production options available)\n');
  for (const [platform, def] of Object.entries(PLATFORMS)) {
    const isAdvanced = platform === 'systems';
    if (isAdvanced && !showAdvanced) continue;
    console.log(`${def.label}${isAdvanced ? ' [advanced]' : ''}:`);
    for (const id of def.stacks) {
      const s = STACKS[id];
      if (s) console.log(`  - ${id} (${s.label})`);
    }
    console.log('');
  }
  console.log('Tip: use MVP for the quickest demo, then upgrade to Production.');
  console.log('Full options and inclusions: docs/STACKS.md');
  if (showAdvanced) {
    console.log('\nAdvanced / Build-Your-Own-X map:');
    for (const item of BUILD_YOUR_OWN_X) console.log(`- ${item.category}: ${item.status} (${item.stacks.join(', ')})`);
    console.log('\nDetails: docs/BUILD_YOUR_OWN_X_MAP.md');
  } else {
    console.log('Advanced systems track: vb stacks --advanced');
  }
}
