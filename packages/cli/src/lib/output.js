export function wantsJson(argv) {
  return argv.includes('--json');
}

export function printResult({ json, data, text }) {
  if (json) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  if (text) console.log(text);
}
