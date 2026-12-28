import test from 'node:test';
import assert from 'node:assert/strict';
import { recommendSetup } from '../src/lib/recommend.js';

test('recommends mobile setup for phone app', () => {
  const r = recommendSetup('a mobile app for booking appointments');
  assert.equal(r.platform, 'mobile');
  assert.equal(r.stack, 'expo');
});

test('recommends backend setup for API', () => {
  const r = recommendSetup('a python api for my data');
  assert.equal(r.platform, 'backend');
  assert.equal(r.stack, 'fastapi');
});

test('recommends web setup by default', () => {
  const r = recommendSetup('a website for my bakery');
  assert.equal(r.platform, 'web');
});
