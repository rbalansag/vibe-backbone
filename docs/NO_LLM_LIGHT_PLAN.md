# VibeBackbone No-LLM / Lightweight Plan

Status: **PLANNED (code-side, no LLM, no heavy services)**
Date: 2026-12-28

## Goal
Improve VibeBackbone for vibe coders and agents without adding LLM features or heavy runtime dependencies.

## Constraints
- No LLM calls, no local model runtime, no embedding model requirement.
- No heavy services (no DB server, no Docker-required flow, no browser farm).
- Keep default flow simple: `vb start` -> `vb run` -> `vb fix`.
- Safe by default: no destructive fixes, no hidden installs.
- Agent-first: stable `--json` output and clear next actions.

## Out of scope
- Embedding/semantic model quality work.
- AI chat/model routing.
- Playwright/Lighthouse/ZAP/SBOM stacks as required defaults.
- Mobile emulator/cloud build setup.

## Slices (execute in order)

### S1 — JSON/CLI consistency (light)
- Audit commands for consistent human + `--json` behavior.
- Ensure every command returns: `ok, command, state, summary, issues, actions, next`.
- Add missing `next` actions where absent.
- Keep human output short with plain `Next:` lines.

Acceptance:
- Manual smoke: `start/fix/run/doctor/check/build/quality/status/adopt/save/deploy/stop/map/index` show next actions.
- `--json` shape is consistent.

### S2 — Fast local index (no embeddings)
- Improve keyword/symbol index only (JSON file).
- Add/keep symbol extraction for JS/TS/Python/Go/Rust/C/C++/Verilog basics.
- Add route/entry/config detection (Next/Nuxt/FastAPI/Go/Rust/CMake/Make).
- `vb map` ranks by keyword + file/symbol/path signals; no model.

Acceptance:
- `vb index` + `vb map "..."` works on sample web/backend/systems projects.
- No network calls.

### S3 — Lightweight quality gates
- Keep gates local and optional: secret-pattern scan, `.env` ignore check, project scripts, make/cmake/cargo checks, `npm audit`/`osv-scanner` only if installed.
- Add `.vibe-backbone/gates.json` policy (`level`, `disable`, `timeoutMs`).
- Never fail because a tool is missing; report skipped.

Acceptance:
- `vb quality --json` returns pass/fail/skipped with next actions.
- Works with no extra tools installed.

### S4 — Toolchain doctor (no auto-install by default)
- Detect missing tools for selected stack (node/python/go/rust/gcc/cmake/make/iverilog).
- Print exact install command per OS when known.
- Optional explicit `--install-tools` only; default is report-only.

Acceptance:
- Missing tool gives blocked issue + install command.
- No hidden install.

### S5 — Templates/recipes (simple)
- Improve starter READMEs and `docs/RECIPES.md` for supported stacks.
- Add BYOX starter recipes (C/C++/Rust/Verilog/OS-barebones) with “toolchain required” note.
- Keep `vb stacks` simple by default; advanced behind `--advanced`.

Acceptance:
- New user can pick stack and run command from docs/CLI output.
- Default help stays small.

### S6 — CI/local smoke (no heavy runners)
- Keep Ubuntu CI for web/backend/scripts/systems starters.
- Smoke: init/start/fix/adopt/run-once/map/doctor on selected templates.
- No mobile emulator, no GPU, no LLM.

Acceptance:
- CI green on ubuntu-available stacks.
- Local smoke script/commands documented.

## Small backlog (after S1-S6)
- Better `vb status` (last error + suggested command).
- `vb run --once` clearer non-zero handling and log path.
- More symbol patterns (C++ classes/methods, Rust impl/trait).
- Simple “project map” text output for humans.
