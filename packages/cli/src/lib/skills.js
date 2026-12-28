import path from 'node:path';
import fs from 'fs-extra';
import { ensureVbDir, vbPath, writeJsonFile, readJsonFile, writeStatus, SKILLS_FILE } from './project-state.js';

const CORE = ['ponytail', 'systematic-debugging', 'investigate-first', 'safe-refactor', 'verify-and-stop', 'best-practices'];

const STACK_SKILLS = {
  nextjs: ['vercel-react-best-practices', 'frontend-design', 'accessibility', 'webapp-testing'],
  nuxt: ['frontend-design', 'accessibility', 'webapp-testing'],
  'static-site': ['frontend-design', 'accessibility', 'webapp-testing'],
  fastapi: ['python-fastapi', 'api-testing', 'security-basics'],
  'python-script': ['python-quality', 'security-basics'],
  'node-api': ['node-api', 'api-testing', 'security-basics'],
  'node-script': ['node-quality', 'security-basics'],
  go: ['go-quality', 'api-testing', 'security-basics'],
  'rust-axum': ['rust-quality', 'api-testing', 'security-basics'],
  expo: ['vercel-react-best-practices', 'frontend-design', 'accessibility', 'mobile-testing'],
  flutter: ['mobile-testing', 'accessibility'],
  swiftui: ['mobile-testing', 'accessibility'],
  compose: ['mobile-testing', 'accessibility'],
  pygame: ['game-development', 'python-quality'],
  godot: ['game-development'],
  unity: ['game-development'],
  webgpu: ['game-development', 'frontend-design'],
};

const SKILL_DOCS = {
  ponytail: { name: 'Ponytail', description: 'Keep changes small, clear, and minimal.', body: 'Make the smallest change that solves the task. Avoid over-engineering. Explain in plain language.' },
  'systematic-debugging': { name: 'Systematic Debugging', description: 'Debug with evidence before fixing.', body: 'Reproduce the issue, read errors, find root cause, then fix. Do not guess.' },
  'investigate-first': { name: 'Investigate First', description: 'Understand before editing.', body: 'Inspect the code and behavior before changing it. Confirm the cause with evidence.' },
  'safe-refactor': { name: 'Safe Refactor', description: 'Refactor without changing behavior.', body: 'Keep behavior the same. Make small steps and run checks after each step.' },
  'verify-and-stop': { name: 'Verify and Stop', description: 'Prove it works, then stop.', body: 'Run the relevant check/test and confirm the result. Do not add extra work.' },
  'best-practices': { name: 'Best Practices', description: 'Security and quality basics.', body: 'No secrets in code. Validate input. Handle errors clearly. Keep dependencies tidy.' },
  'vercel-react-best-practices': { name: 'React Best Practices', description: 'React/Next performance and structure.', body: 'Use clear components, avoid unnecessary re-renders, keep server/client boundaries clean.' },
  'frontend-design': { name: 'Frontend Design', description: 'Build clear, usable UI.', body: 'Make UI clear, accessible, and consistent. Avoid clutter.' },
  accessibility: { name: 'Accessibility', description: 'Basic accessibility checks.', body: 'Use labels, keyboard support, contrast, and readable content.' },
  'webapp-testing': { name: 'Web App Testing', description: 'Test web flows.', body: 'Run smoke tests for main pages and key user actions.' },
  'python-fastapi': { name: 'Python FastAPI', description: 'FastAPI service rules.', body: 'Use Pydantic schemas, thin routes, async-safe code, and tests for endpoints.' },
  'api-testing': { name: 'API Testing', description: 'Test API behavior.', body: 'Test success, validation errors, and auth/error cases.' },
  'security-basics': { name: 'Security Basics', description: 'Basic security checks.', body: 'Scan for secrets, unsafe deps, and risky config before release.' },
  'python-quality': { name: 'Python Quality', description: 'Python quality checks.', body: 'Keep code typed/clear, run lint/tests, avoid blocking async code.' },
  'node-api': { name: 'Node API', description: 'Node API rules.', body: 'Validate input, handle errors, keep routes thin, add tests.' },
  'node-quality': { name: 'Node Quality', description: 'Node quality checks.', body: 'Run lint/tests/build and keep modules small.' },
  'go-quality': { name: 'Go Quality', description: 'Go quality checks.', body: 'Handle errors explicitly, keep packages small, run go test.' },
  'rust-quality': { name: 'Rust Quality', description: 'Rust quality checks.', body: 'Prefer clear errors, run cargo test/clippy, avoid unsafe code unless needed.' },
  'mobile-testing': { name: 'Mobile Testing', description: 'Mobile smoke testing.', body: 'Test launch, main flow, and error states on target platform.' },
  'game-development': { name: 'Game Development', description: 'Game dev workflow.', body: 'Run the game, verify the main loop/scene, and check performance/smoke behavior.' },
};

export function resolveSkills({ stack, profile = 'mvp' }) {
  const stackSkills = STACK_SKILLS[stack] || [];
  const extra = profile === 'production' ? ['security-basics', 'api-testing'] : [];
  return [...new Set([...CORE, ...stackSkills, ...extra])];
}

function skillMarkdown(id) {
  const doc = SKILL_DOCS[id] || { name: id, description: 'Project skill.', body: 'Follow project guardrails and keep changes small.' };
  return `---\nname: ${id}\ndescription: ${doc.description}\n---\n\n# ${doc.name}\n\n${doc.body}\n`;
}

export async function syncSkills(cwd, { stack = 'unknown', profile = 'mvp' } = {}) {
  await ensureVbDir(cwd);
  const skills = resolveSkills({ stack, profile });
  const installed = [];
  for (const id of skills) {
    const md = skillMarkdown(id);
    const targets = [
      vbPath(cwd, 'skills', id, 'SKILL.md'),
      path.join(cwd, '.agents', 'skills', id, 'SKILL.md'),
    ];
    for (const t of targets) {
      await fs.ensureDir(path.dirname(t));
      await fs.writeFile(t, md, 'utf8');
    }
    installed.push({ id, paths: targets.map((t) => path.relative(cwd, t)) });
  }
  const manifest = { version: 1, stack, profile, installedAt: new Date().toISOString(), skills };
  await writeJsonFile(vbPath(cwd, SKILLS_FILE), manifest);
  await writeStatus(cwd, { skills: { count: skills.length, stack, profile } });
  return manifest;
}

export async function readSkills(cwd) {
  return await readJsonFile(vbPath(cwd, SKILLS_FILE));
}
