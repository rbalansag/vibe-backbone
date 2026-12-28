import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bin = path.join(root, 'bin', 'vibe-backbone.js');

function run(args, cwd) {
  return spawnSync(process.execPath, [bin, ...args], { cwd, encoding: 'utf8' });
}

test('init + doctor + check works for nextjs starter', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-smoke-'));
  const r = run(['init', 'my-app', '--yes', '--platform', 'web', '--stack', 'nextjs', '--arch', 'layered', '--design', 'tailwind-shadcn', '--domain', 'saas', '--no-docker', '--no-git'], tmp);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const proj = path.join(tmp, 'my-app');
  assert.ok(fs.existsSync(path.join(proj, 'src/app/page.tsx')));
  assert.ok(fs.existsSync(path.join(proj, 'vibe-backbone.config.json')));

  const check = run(['check'], proj);
  assert.equal(check.status, 0, check.stderr + check.stdout);

  const doctor = run(['doctor'], proj);
  assert.equal(doctor.status, 0, doctor.stderr + doctor.stdout);
  assert.match(doctor.stdout, /Project looks healthy/);
});

test('init + doctor + check works for fastapi starter', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-smoke-'));
  const r = run(['init', 'my-api', '--yes', '--platform', 'backend', '--stack', 'fastapi', '--arch', 'layered', '--design', 'none', '--domain', 'none', '--no-docker', '--no-git'], tmp);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const proj = path.join(tmp, 'my-api');
  assert.ok(fs.existsSync(path.join(proj, 'app/main.py')));
  assert.ok(fs.existsSync(path.join(proj, 'requirements.txt')));

  const check = run(['check'], proj);
  assert.equal(check.status, 0, check.stderr + check.stdout);

  const doctor = run(['doctor'], proj);
  assert.equal(doctor.status, 0, doctor.stderr + doctor.stdout);
  assert.match(doctor.stdout, /Project looks healthy|No unsaved changes|Git project ready/);
});

test('init + doctor + check works for node-api starter', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-smoke-'));
  const r = run(['init', 'my-api', '--yes', '--platform', 'backend', '--stack', 'node-api', '--arch', 'layered', '--design', 'none', '--domain', 'none', '--no-docker', '--no-git'], tmp);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const proj = path.join(tmp, 'my-api');
  assert.ok(fs.existsSync(path.join(proj, 'src/index.ts')));
  assert.ok(fs.existsSync(path.join(proj, 'package.json')));

  const check = run(['check'], proj);
  assert.equal(check.status, 0, check.stderr + check.stdout);

  const doctor = run(['doctor'], proj);
  assert.equal(doctor.status, 0, doctor.stderr + doctor.stdout);
  assert.match(doctor.stdout, /Project looks healthy|No unsaved changes|Git project ready/);
});

test('init + doctor + check works for python-script starter', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-smoke-'));
  const r = run(['init', 'my-script', '--yes', '--platform', 'backend', '--stack', 'python-script', '--arch', 'layered', '--design', 'none', '--domain', 'none', '--no-docker', '--no-git'], tmp);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const proj = path.join(tmp, 'my-script');
  assert.ok(fs.existsSync(path.join(proj, 'app/main.py')));
  assert.ok(fs.existsSync(path.join(proj, 'requirements.txt')));

  const check = run(['check'], proj);
  assert.equal(check.status, 0, check.stderr + check.stdout);

  const doctor = run(['doctor'], proj);
  assert.equal(doctor.status, 0, doctor.stderr + doctor.stdout);
  assert.match(doctor.stdout, /python -m app\.main/);
});

test('init + doctor + check works for node-script starter', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-smoke-'));
  const r = run(['init', 'my-script', '--yes', '--platform', 'backend', '--stack', 'node-script', '--arch', 'layered', '--design', 'none', '--domain', 'none', '--no-docker', '--no-git'], tmp);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const proj = path.join(tmp, 'my-script');
  assert.ok(fs.existsSync(path.join(proj, 'src/index.ts')));
  assert.ok(fs.existsSync(path.join(proj, 'package.json')));

  const check = run(['check'], proj);
  assert.equal(check.status, 0, check.stderr + check.stdout);

  const doctor = run(['doctor'], proj);
  assert.equal(doctor.status, 0, doctor.stderr + doctor.stdout);
  assert.match(doctor.stdout, /Project looks healthy|No unsaved changes|Git project ready/);
});

test('init + doctor + check works for static-site starter', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-smoke-'));
  const r = run(['init', 'my-site', '--yes', '--platform', 'web', '--stack', 'static-site', '--arch', 'flat', '--design', 'none', '--domain', 'none', '--no-docker', '--no-git'], tmp);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const proj = path.join(tmp, 'my-site');
  assert.ok(fs.existsSync(path.join(proj, 'public/index.html')));
  assert.ok(fs.existsSync(path.join(proj, 'README.md')));

  const check = run(['check'], proj);
  assert.equal(check.status, 0, check.stderr + check.stdout);

  const doctor = run(['doctor'], proj);
  assert.equal(doctor.status, 0, doctor.stderr + doctor.stdout);
  assert.match(doctor.stdout, /Project looks healthy|No unsaved changes|Git project ready/);
});

test('init + doctor + check works for go starter', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-smoke-'));
  const r = run(['init', 'my-api', '--yes', '--platform', 'backend', '--stack', 'go', '--arch', 'layered', '--design', 'none', '--domain', 'none', '--no-docker', '--no-git'], tmp);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const proj = path.join(tmp, 'my-api');
  assert.ok(fs.existsSync(path.join(proj, 'cmd/server/main.go')));
  assert.ok(fs.existsSync(path.join(proj, 'go.mod')));

  const check = run(['check'], proj);
  assert.equal(check.status, 0, check.stderr + check.stdout);

  const doctor = run(['doctor'], proj);
  assert.equal(doctor.status, 0, doctor.stderr + doctor.stdout);
  assert.match(doctor.stdout, /go run \.\/cmd\/server/);
});
