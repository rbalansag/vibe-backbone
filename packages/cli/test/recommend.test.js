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

test('recommends web app for booking app', () => {
  const r = recommendSetup('a booking app for my salon');
  assert.equal(r.platform, 'web');
  assert.equal(r.stack, 'nextjs');
});

test('recommends backend for chatbot api', () => {
  const r = recommendSetup('an ai chatbot api');
  assert.equal(r.platform, 'backend');
  assert.equal(r.stack, 'fastapi');
});

test('recommends go for cli tool', () => {
  const r = recommendSetup('a command line tool for files');
  assert.equal(r.platform, 'backend');
  assert.equal(r.stack, 'go');
});

test('recommends web for portfolio site', () => {
  const r = recommendSetup('a personal portfolio website');
  assert.equal(r.platform, 'web');
  assert.equal(r.stack, 'nextjs');
});

test('recommends node api for typescript backend', () => {
  const r = recommendSetup('a node typescript api for my app');
  assert.equal(r.platform, 'backend');
  assert.equal(r.stack, 'node-api');
});

test('recommends python script for scraper', () => {
  const r = recommendSetup('a python script to scrape data');
  assert.equal(r.platform, 'backend');
  assert.equal(r.stack, 'python-script');
});

test('recommends node script for worker', () => {
  const r = recommendSetup('a node worker to process jobs');
  assert.equal(r.platform, 'backend');
  assert.equal(r.stack, 'node-script');
});

test('recommends static site for simple landing page', () => {
  const r = recommendSetup('a simple landing page for my business');
  assert.equal(r.platform, 'web');
  assert.equal(r.stack, 'static-site');
});

test('recommends pygame for python pixel rpg', () => {
  const r = recommendSetup('a python pixel rpg game');
  assert.equal(r.platform, 'game');
  assert.equal(r.stack, 'pygame');
});
