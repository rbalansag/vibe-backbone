# VibeBackbone Plan

## Goal

VibeBackbone is the main starting point for building software for non-developers and for people who vibe-code with AI.

A person describes what they want to build in plain language. VibeBackbone picks the best tech stack, creates the project, adds safety rules, and keeps the project secure and organized.

## Who it is for

- Non-developers who want to build software without choosing technical tools.
- People who vibe-code with AI and need a safe, consistent project backbone.

## Core product behavior

1. Ask the person what they want to build in plain language.
2. Recommend the best tech stack and explain the choice in simple words.
3. Create the project with the right folder structure and starter files.
4. Add guardrail rules (`.cursor/rules/*.mdc`), `AGENTS.md`, and `llms.txt`.
5. Add security and project basics (env validation, safe defaults, ignore files).
6. Help the person save work to GitHub without knowing git.

## Current state (2026-12-28)

- CLI exists: `init`, `sync`, `check`.
- `init` is a fixed-choice wizard (user picks platform/stack/architecture). It does not recommend a stack from a plain-language request.
- Rule/SDK packages exist in source form.
- No CI workflow files, no tests, no built `dist` verified in this check.
- GitHub save flow for non-developers does not exist yet.

## Phases

### Phase 1 — Safe foundation (now)

- [x] Rename project to VibeBackbone.
- [x] Update goal/description.
- [x] Add `vibe-backbone save` for non-developer GitHub save/push flow (first version).
- [x] Add clear plain-English docs for install, setup, and save.
- [x] Add CI workflow (`.github/workflows/ci.yml`) and release workflow (`.github/workflows/release.yml`).
- [x] Add Changesets config (`.changeset/`) for package releases.
- [ ] Add tests for CLI commands and rule sync/check behavior.
- [ ] Build and verify: `npm ci && npm run build && npm run rules:check`.

### Phase 2 — Stack recommendation

- [x] Add a plain-language project intake prompt.
- [x] Define a stack recommendation map (project type -> recommended stack) with simple reasons.
- [x] Make `init` recommend a stack first, then let the user accept or change it.
- [ ] Support more stacks/languages over time (start with the most common web/backend/mobile cases).

### Phase 3 — Full project backbone

- [x] Generate working starter projects for supported stacks (not only rules). Done: nextjs, nuxt, static-site, expo, fastapi, go, flutter, swiftui, kotlin-compose, rust-axum, unity, godot, webgpu, node-api, python-script, node-script.
- [ ] Add security baseline per stack (env, secrets, auth defaults, dependency checks).
- [x] Add project health check command (rules, env, git, tests/build basics) (`doctor`).
- [~] Add guided “publish/deploy” flow for common targets. First slice: `release-note` command.

## Checklist (next actions)

- [x] Implement `save` command (GitHub setup + commit + push, plain English, safe confirmations).
- [x] Register `save` in CLI help and README.
- [x] Smoke-test `save` command paths (help/syntax).
- [ ] Commit and push `save` feature.
- [ ] Add CI workflow file.
- [ ] Add release workflow file.
- [x] Add basic tests (including smoke tests for nextjs, fastapi, node-api).
- [ ] Run build and rule checks.
