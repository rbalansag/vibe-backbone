import { PLATFORMS, STACKS } from '../templates/layouts.js';
import { wantsJson, printResult } from '../lib/output.js';
import { makeResult } from '../lib/result.js';

export async function stacks(argv = []) {
  const json = wantsJson(argv);
  const items = Object.entries(PLATFORMS).map(([platform, def]) => ({ platform, label: def.label, stacks: def.stacks.map((id) => ({ id, label: STACKS[id]?.label || id })) }));
  const result = makeResult({ command: 'stacks', state: 'ready', summary: 'Stacks listed.', items, next: [{ label: 'Create a project', command: 'vb new my-app' }], learn: [{ title: 'Stack details', doc: 'docs/STACKS.md' }] });
  if (json) { printResult({ json: true, data: result }); return; }
  console.log('VibeBackbone stacks (MVP / Production options available)\n');
  for (const [platform, def] of Object.entries(PLATFORMS)) {
    console.log(`${def.label}:`);
    for (const id of def.stacks) {
      const s = STACKS[id];
      if (s) console.log(`  - ${id} (${s.label})`);
    }
    console.log('');
  }
  console.log('Tip: use MVP for the quickest demo, then upgrade to Production.');
  console.log('Full options and inclusions: docs/STACKS.md');
}
