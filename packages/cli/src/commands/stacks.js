import { PLATFORMS, STACKS } from '../templates/layouts.js';

export async function stacks() {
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
