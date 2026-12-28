export function wantsJson(argv) {
  return argv.includes('--json');
}

function lines(items = [], prefix = '- ') {
  return items.map((item) => {
    if (!item) return null;
    if (typeof item === 'string') return `${prefix}${item}`;
    const label = item.label || item.title || item.name || '';
    const cmd = item.command ? `: ${item.command}` : '';
    const doc = item.doc ? `: ${item.doc}` : '';
    const detail = item.detail ? ` — ${item.detail}` : '';
    return `${prefix}${label}${cmd}${doc}${detail}`.trim();
  }).filter(Boolean);
}

export function formatNext(data = {}) {
  const out = [];
  const next = lines(data.next);
  const learn = lines(data.learn);
  if (next.length) out.push('', 'Next:', ...next);
  if (learn.length) out.push('', 'Learn more:', ...learn);
  return out.join('\n');
}

export function printResult({ json, data, text }) {
  if (json) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  const body = text || (data?.summary ? String(data.summary) : '');
  const extra = body.includes('\nNext:') || body.startsWith('Next:') ? '' : formatNext(data);
  const msg = [body, extra].filter((x) => x && x.length).join('\n').trim();
  if (msg) console.log(msg);
}
