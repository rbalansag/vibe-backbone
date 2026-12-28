import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bin = path.join(root, 'bin', 'vibe-backbone.js');

function run(args) {
  return spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8' });
}

test('help command prints usage', () => {
  const r = run(['--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /vibe-backbone/);
  assert.match(r.stdout, /save/);
});

test('save --help prints save usage', () => {
  const r = run(['save', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Save your project to GitHub/);
});

test('unknown command fails', () => {
  const r = run(['nope']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr + r.stdout, /Unknown command/);
});

test('help command prints friendly steps', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /What to do:/);
  assert.match(r.stdout, /vibe-backbone-cli save/);
});

test('status alias prints doctor help', () => {
  const r = run(['status', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Check if your project looks healthy/);
});

test('deploy --help prints deploy usage', () => {
  const r = run(['deploy', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /deploy/i);
});
