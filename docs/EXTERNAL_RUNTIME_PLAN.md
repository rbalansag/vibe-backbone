# VibeBackbone External/Runtime Plan (HOLD)

Status: **HOLD (paused)**
Date: 2026-12-28
Owner: vibe-backbone

## Purpose
Track the remaining work that depends on external tools, model/runtime choices, or OS-level process management. This is separate from core CLI/product flow.

## Scope (remaining)

### 1) Semantic embeddings for `vb map` (optional upgrade)
Current: local keyword/symbol + bag-of-words cosine scoring (no external model).
Goal: better semantic retrieval for plain-language questions.

Plan:
- Add index schema version bump (`index.version=2`) with optional `embedding` metadata per file/chunk.
- Provider interface: `local` (default), `ollama` (local model), `openai-compatible` (user-configured).
- Default stays local/offline; embeddings are opt-in (`vb index --embeddings` / config flag).
- Cache embeddings by file hash; only re-embed changed chunks.
- Fallback: if provider unavailable, use current local scorer.
- Privacy: never send code off-machine unless user explicitly configures remote provider.

Acceptance:
- `vb map "where is auth config"` returns relevant file in TS/Python sample with embeddings off/on.
- No network calls in default mode.
- Re-index of unchanged project does not re-embed unchanged files.

### 2) Real multi-worker supervisor (daemon-level)
Current: `vb dev` MVP runs app + watcher/index/quality in one process; optional background build.
Goal: stable managed workers with restart/log isolation.

Plan:
- Worker spec: `app`, `index`, `quality`, `build` (later `security`, `test`).
- Add `.vibe-backbone/pids.json` + per-worker logs in `.vibe-backbone/logs/<worker>.log`.
- Commands: `vb dev` (foreground supervisor), `vb dev --background` (detached), `vb stop`, `vb status --json` (worker health).
- Restart policy: app restarts on crash (bounded backoff); index/quality restart on failure; build never auto-restarts.
- Agent contract: status JSON includes `workers.{name}.{state,pid,lastExit,log}`.

Acceptance:
- Kill/restart one worker does not kill others.
- `vb status --json` shows worker states/log paths.
- `vb stop` stops detached workers cleanly.

### 3) Deep quality/security gates (tool-detected, CI/toolchain-aware)
Current: lightweight secret/script checks; detects Gitleaks/Semgrep/Trivy when installed.
Goal: full gate matrix from `docs/QUALITY_GATES_PLAN.md`.

Plan:
- Gate runner interface: `detect()` -> `run()` -> normalized JSON report.
- Tools (when available): Gitleaks secrets, Semgrep SAST, Trivy SCA/SBOM/container, OSV-Scanner, Playwright smoke (web), k6/Lighthouse optional.
- Mobile/native/game: toolchain-aware checks only (Xcode/Android SDK/Unity/Godot installed); skip with plain reason when missing.
- Policy: warn vs block by level (save/ready/production).
- Reports: `.vibe-backbone/reports/<gate>.json`; plain summary in `status.json`.

Acceptance:
- Missing tool => “skipped (tool not installed)”, not crash.
- Installed tool failure => actionable issue in JSON + plain message.
- CI runs tool-available gates only.

### 4) Template smoke CI matrix expansion
Current: smoke covers Next.js, Node API, Python script.
Goal: cover all starter families by toolchain availability.

Plan:
- Split CI jobs by toolchain: node/python/go/rust/flutter/android/unity/godot.
- Each job: generate -> install -> build/test/run smoke command.
- Cache deps; mark heavy jobs nightly/manual where runners are expensive.
- Keep PR smoke fast (node+python) and nightly full matrix.

Acceptance:
- Every starter has at least one automated smoke path (PR-fast or nightly).
- Failures point to stack + command.

### 5) Release/publish operations
Current: npm publish workflow exists; skips without token.
Goal: safe public release path.

Plan:
- Add `NPM_TOKEN` secret, confirm `@rbalansag` scope ownership.
- Dry-run publish in CI, then real publish on tagged release.
- Verify generated project install from public npm (no GitHub Packages auth).
- Add migration notes when generated project contract changes.

Acceptance:
- `npm view @rbalansag/vibe-backbone-cli version` matches release.
- Fresh generated TS project installs with plain `npm install`.

## Risks
- Embeddings can add slow deps and privacy confusion -> keep local/opt-in default.
- Daemon process management is OS-specific -> start with foreground supervisor + detached PID mode.
- Security tools produce noisy false positives -> warn-first, block only on clear/high-signal rules.
- Full CI matrix is expensive -> split PR-fast/nightly.

## Order
1. Publish/release ops (unblocks real users)
2. Supervisor worker logs/status hardening
3. Gate runner interface + tool adapters
4. CI matrix expansion
5. Embeddings opt-in

## Hold note
Do not implement this plan until explicitly resumed. New findings should be appended here.

## MVP alignment (2026-12-28)
Shipped after this plan was drafted: `start/fix/adopt/run`, standard JSON/report envelope (`lib/result.js`, `.vibe-backbone/reports/`), index v1 with incremental reuse + local cosine scoring, `vb run/dev` MVP supervisor.

Adjustments:
- **Contract:** all worker/gate/status outputs must reuse the standard envelope and report artifacts; do not invent a second schema.
- **Embeddings (1):** current baseline is index v1 (keyword/symbol/route + local cosine). Embeddings are v2 additive (`index.version=2`, opt-in). Keep `vb map --json` `matches` compatible.
- **Supervisor (2):** `vb run` is primary UX; `vb dev` is advanced worker command. Worker health goes in `status.json.workers` and `--json` envelope. Reuse `.vibe-backbone/logs/`.
- **Gates (3):** integrate with `start/fix/quality` and report envelope. Missing tool => skipped with action hint, not crash.
- **CI matrix (4):** add smoke for `adopt` idempotency and `start --json` on generated projects.
- **Publish (5):** external blocker remains (`NPM_TOKEN`, `@rbalansag` npm scope ownership). Code/workflow prep is implementable; real publish verification is blocked until credentials exist.
- **Repo study status:** done (MVP) = start-here router, next-step, checked/changed/skipped reports, recipes. Still open = deeper agent command cards, per-stack playbooks.


## Repo Study (similar projects)

Source: public README pages fetched 2026-12-28.

### 1) `soumatheusgomes/vibe-coding-toolkit`
Observed:
- Clear entry points by situation ("I have an idea / I already have a project / I need to prepare my machine / specific problem").
- Strong copy-paste prompt flow (`Read ...prompt.md and execute...`).
- Covers machine setup + bootstrap + existing-project upgrade, with docs/prompts/templates/skills/MCP/validation.
- Emphasizes rerunnable setup, evidence/limits, preserve existing stack, diagnose before changing.

What went well:
- Low-friction onboarding and decision routing.
- "Rerun is maintenance" mental model.
- Explicit evidence/limits (trust).

Adopt in VibeBackbone (without malforming goal):
- Add a single "Start here" router in README/`vb help` by user situation (new idea / existing project / broken setup / deploy).
- Make every command printable as an agent prompt/recipe (we already have CLI; add "agent command card" output).
- Add "what was checked / what changed / what was skipped" report after `init/doctor/fix`.
- Keep setup rerunnable/idempotent (already mostly true).

Do not copy:
- Do not turn VibeBackbone into a prompt-only toolkit; keep executable CLI/product behavior.

### 2) `datawhalechina/easy-vibe`
Observed:
- Polished learning product: multilingual, staged learning map, interactive tutorials/demos, clear beginner paths.
- Strong visual onboarding ("choose your path", progression panels, gifs).

What went well:
- Excellent beginner UX and path selection.
- Progression from zero -> project -> advanced.

Adopt in VibeBackbone:
- Add plain-language "choose your path" in `README` and `vb help` (website/app/game/backend).
- Add "next best step" after each command result (already partly in help/doctor; make consistent).
- Add small demo recipes/examples per stack (copy-paste goals).

Do not copy:
- Do not become a course/docs-only repo; keep commands that actually run/fix/build.

### 3) `2025Emma/vibe-coding-cn` (vibe-coding-cn)
Observed:
- Large "AI workstation/arsenal" repo: prompts, skills, docs, libraries, methodology.
- Emphasis on planning/memory/externalized context and prompt assets.

What went well:
- Rich prompt/skill asset library.
- Strong planning/context-externalization philosophy.

Adopt in VibeBackbone:
- Keep skills/prompt assets structured and versioned (`.vibe-backbone/skills`, repo skills docs).
- Add "plan/save context" artifacts for agent runs (`PLAN.md`/status/report) with clear lifecycle.
- Add curated stack playbooks (tested commands + common fixes) as data, not hardcoded prose.

Do not copy:
- Avoid giant unstructured prompt dump; keep assets mapped to commands/stacks and testable.

### 4) `codecrafters-io/build-your-own-x`
Observed:
- Curated index of step-by-step "build your own X" tutorials.
- Very simple format, strong scope, easy to scan.

What went well:
- Simple curation/index pattern.
- Clear "recipe" expectation.

Adopt in VibeBackbone:
- Maintain a curated "recipes" index: stack -> init command -> run command -> deploy path -> known fixes.
- Keep docs scannable and command-first.

Do not copy:
- No executable product; VibeBackbone must remain runnable/tooling-first.

## Product guardrails (do not malform)
- Agent-first CLI stays the product (not docs-only, not prompt-only).
- Plain language for vibe coders; JSON/commands for agents.
- Safe by default (no overwrite, no destructive git actions without explicit user action).
- Local-first index/status; external services opt-in.
- Rerunnable/idempotent commands.
