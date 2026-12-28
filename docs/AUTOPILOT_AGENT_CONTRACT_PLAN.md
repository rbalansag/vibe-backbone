# VibeBackbone Autopilot + Agent Contract Plan (HOLD)

Status: **IMPLEMENTED (MVP, 2026-12-28)** — remaining polish can be appended
Date: 2026-12-28
Owner: vibe-backbone

## Goal
Make VibeBackbone usable by a vibe coder who does not know the language or tech stack, while keeping full control for coding agents and real developers.

Default experience: one safe command detects the situation, applies safe fixes, and tells the user the next step in plain language.

## Users
- Vibe coder: wants “make it work” with minimal choices.
- Coding agent: needs stable machine-readable commands/status/reports.
- Real developer: needs explicit commands, flags, logs, and no hidden destructive behavior.

## Current state (codebase scan)
Works now:
- `init/new` scaffolds project, recommends setup from plain-language idea, creates `.env` from `.env.example`, writes guardrails/config/AGENTS/llms, syncs skills, builds index, writes status.
- `check/doctor/status/map/index/skills/dev/quality/build` exist; most have `--json`.
- `doctor --fix` can bootstrap `.env`. `sync/fix` updates guardrails. `update/up` updates package versions.
- `dev` runs app + watcher + incremental index rebuild + lightweight quality + optional background build.
- Local state in `.vibe-backbone/` (`status.json`, `skills.json`, index, logs).

Gaps:
- No existing-project adopt flow.
- No single autopilot command for non-technical users.
- JSON/output schema is inconsistent across commands.
- No standard checked/changed/skipped/next report.
- Help/docs are command lists, not situation-based routing.

## Defaults (chosen)
1. **Autopilot default:** safe/non-destructive fixes are applied automatically by default; report what changed. Destructive/risky actions require explicit confirmation/flag.
2. **Existing projects (`adopt`):** creates missing VibeBackbone files only (`VIBEBACKBONE.md`, config, `.env.example` copy to `.env` only if missing, `.vibe-backbone` state/index/skills, AGENTS/llms when missing). Never overwrites existing files.
3. **Command names:** keep existing names for devs/compat (`doctor`, `sync`, `dev` etc.) and add vibe-coder aliases/primary commands (`start`, `run`, `fix`, `adopt`). Help shows vibe names first.
4. **JSON contract:** standardize schema now (first implementation slice) before new features.
5. **Publish/release ops:** remain on hold (separate plan).
6. **Scope boundary:** `adopt`/`start` prepare the project and report the one next run command; they do not auto-install deps or auto-run the app unless user runs `vb run` (or explicit `--run` flag in a later slice).

## Proposed command model

### Vibe-coder primary commands
- `vb start` — detect situation, apply safe fixes, show next step.
- `vb run` — run project (dev mode) with watcher/index/quality status.
- `vb fix` — apply safe fixes (guardrails sync, env bootstrap, index/skills refresh).
- `vb adopt` — onboard existing project safely (no overwrite).

### Existing/advanced commands (kept)
- `init/new`, `save`, `check`, `doctor`, `sync`, `update`, `map`, `index`, `skills`, `dev`, `quality`, `build`, `deploy`, `stacks`, `release-note`, `status`.

## Behavior contract

### Learning mode rule (default = do, not teach)
- Default: execute safe autopilot flow (`start/run/fix/adopt`) and return result + one next step.
- After success/failure: offer optional `Learn more` (0-2 short recipes for this exact stack/task). Never block on reading.
- Only switch to guided steps when automation is blocked (missing toolchain/token/permission/unsafe choice).
- Do not require reading before create/run/fix.

### Safe auto-fix (default)
May do automatically:
- create `.env` from `.env.example` when `.env` missing
- create `.vibe-backbone/` state, index, skills manifest
- sync missing/outdated guardrails when non-destructive
- regenerate local index

Must NOT do automatically:
- overwrite existing source files
- overwrite existing `.env`
- force git actions, push, reset, delete
- install dependencies or run long/heavy tasks unless explicitly requested
- change user code behavior

### Standard JSON envelope (all commands)
```json
{
  "ok": true,
  "command": "start",
  "state": "ready|needs_fix|blocked|running",
  "summary": "Plain-language one-line summary",
  "issues": [{"code":"ENV_MISSING","message":"...","safeFix":true}],
  "actions": [{"id":"create_env","status":"applied|skipped|suggested","detail":"..."}],
  "artifacts": [{"kind":"report","path":".vibe-backbone/reports/start-*.json"}],
  "next": [{"label":"Run project","command":"vb run"}],
  "learn": [{"title":"How this project runs","command":"vb help"}]
}
```

Human output (default): same info in plain language:
- What I checked
- What I changed
- What needs you
- Next step
- Learn more (optional, 0-2 items, never blocking)

## Implementation slices (when resumed)

### Slice 1 — Contract + report foundation
- Add shared result schema/helper (`lib/result.js` or extend `lib/output.js`).
- Add report writer to `.vibe-backbone/reports/`.
- Add `--json` support to commands missing it (`init`, `sync`, `update`, `save`, `deploy`, `stacks`, `help`, `release-note`).
- Keep backward-compatible human text.

Acceptance:
- Every command supports `--json` with envelope fields.
- Report file written for mutating/check commands.

### Slice 2 — `vb start` / `vb fix` autopilot
- `start`: detect project state (no project/config, existing project not adopted, needs fix, ready).
- Apply safe fixes by default; `--dry-run` reports only.
- `fix`: explicit safe-fix command (alias-friendly for doctor/sync flows).

Acceptance:
- In a generated project with missing `.env` and missing index, `vb start` fixes both and ends with next step.
- No source files overwritten.

### Slice 3 — `vb adopt` for existing projects
- Scan files to detect stack/framework (package.json, pyproject, go.mod, Cargo.toml, pubspec, etc.).
- Create missing VibeBackbone files only; never overwrite.
- Produce adoption report: detected stack, files created, files skipped, risks/unknowns.

Acceptance:
- Running on an existing Next.js/FastAPI repo creates missing VibeBackbone state/guardrails without touching existing source.
- Re-running is idempotent.

### Slice 4 — `vb run` UX
- `run` wraps `dev` with plain-language status and next-step output.
- Shows URL/command/log locations when available.
- Keeps `dev` for advanced users.

Acceptance:
- `vb run --once --json` returns envelope + detected run command.
- Human output gives one clear next step on failure.

### Slice 5 — Help/docs/router
- Update `help`/README to situation-based routing (new idea / existing project / broken / run / save / deploy).
- Add stack recipe index (init -> run -> fix -> deploy -> known fixes).
- Add agent command cards (copy-paste).

Acceptance:
- New user can pick a path without knowing command names.
- Agent can discover JSON commands from help/docs.

## Risks
- Over-automation may surprise users -> only safe/non-destructive defaults; full report.
- Existing-project detection can be wrong -> show detected stack + confidence + allow override flags.
- Schema refactor can break scripts -> keep old fields where possible, add envelope fields.
- Command sprawl/confusion -> keep aliases but one primary name per job.

## Impact on other held plans
- `EXTERNAL_RUNTIME_PLAN.md`: depends on this contract for worker/gate status/report schema.
- `QUALITY_GATES_PLAN.md`: gate runners must emit same report envelope.
- `FOLDER_STRUCTURE_AND_INDEXING_PLAN.md`: adopt/index must follow structure rules; no forced migration of existing repos.
- Publish/release ops remain separate and blocked by token/scope.

## Out of scope (this plan)
- Semantic embeddings provider/model.
- OS daemon/service manager.
- Deep SAST/DAST/SBOM integrations beyond existing lightweight checks.
- Full mobile/native/game CI matrix.
- Auto dependency install/run by default.
