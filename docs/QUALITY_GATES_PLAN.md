Status: **HOLD (paused)** — see `docs/EXTERNAL_RUNTIME_PLAN.md` for remaining external/runtime work.

# VibeBackbone Quality Gates Plan (Draft)

Purpose: add code quality, consistency, and improvement gates without changing the main VibeBackbone flow. This plan is separate on purpose so it can be appended/implemented later.

## Rule
- Gates are added as separate workers/config/checks.
- Do not rewrite existing starter templates or core commands to make gates work.
- Vibe coder sees plain status only. Agent sees full reports.

## Gate levels

### Level 1 — Fast (on save / on change)
Goal: catch obvious problems quickly.

- Format check (stack formatter).
- Lint/static rules (ESLint/Ruff/golangci-lint/clippy as applicable).
- Type check (TS/mypy/pyright when present).
- Secret scan on changed files (Gitleaks).
- Affected unit tests only.

Pass: “Looks good.”
Fail: “Found an issue. Fixing it.” (agent gets report)

### Level 2 — Ready (before “ready to publish”)
Goal: prove the change is safe enough.

- Full lint + type check.
- Full unit/integration tests for affected area.
- Dependency/SCA scan (npm audit/pip-audit/OSV-Scanner).
- SAST baseline (Semgrep/security rules).
- Build check.
- Smoke/E2E check for main flow (Playwright/Maestro/platform test by stack).

Pass: “Ready.”
Fail: block “ready” status; keep last good build.

### Level 3 — Production (scheduled / pre-release)
Goal: deeper checks without slowing daily work.

- Full E2E suite.
- DAST baseline (OWASP ZAP) against staging.
- Container/IaC scan (Trivy) when used.
- SBOM generation.
- Performance smoke (Lighthouse/k6 where relevant).
- ASVS L1 checklist; L2 for auth/payment/personal-data projects.

## Quality gates (what to check)

### Code quality
- Lint passes.
- Type checks pass.
- No unused/dead exports/files (Knip or stack equivalent).
- Complexity/size guard: warn on very large files/functions.
- Tests added/updated for behavior changes.

### Consistency
- Project follows selected stack structure.
- Naming/style matches formatter/linter rules.
- Env access goes through env module.
- API/UI patterns follow stack preset.
- Guardrails (`VIBEBACKBONE.md`) in sync.

### Security
- No secrets in code/history.
- No known high/critical vulnerable deps (policy-based).
- No risky code patterns (SAST rules).
- Auth/input/headers checks for web/API projects.

### Reliability
- App starts.
- Main flow smoke passes.
- Production build passes.
- Error reporting hook present (production profile).

## Agent behavior
- Read `.vibe-backbone/status.json`.
- Fix highest-confidence safe issues first.
- Re-run the smallest failing gate, then widen.
- Never claim fixed without passing check.
- Never weaken tests/rules to pass.

## Vibe-coder view
- Show: `Running`, `Checking`, `Fixing`, `Ready`, `Needs attention`.
- Hide: tool names, logs, raw scan output by default.
- Details only on request.

## Implementation note (later)
Add as new modules/files:
- `packages/cli/src/gates/*` (gate runners)
- `packages/cli/src/workers/*` (background workers)
- `.vibe-backbone/gates.json` (project gate config)
- `.vibe-backbone/status.json` (results)

No changes required to existing starter project files except reading status/config.

## MVP alignment (2026-12-28)
Shipped: `start/fix/adopt/run`, `quality --json`, standard JSON envelope, report artifacts in `.vibe-backbone/reports/`, status in `.vibe-backbone/status.json`.

Adjustments:
- Gate output must use standard envelope/report (`ok,command,state,summary,issues,actions,artifacts,next,learn`).
- Integrate with commands: `start/fix` (safe fixes + quick checks), `quality` (on-demand), supervisor (background later).
- Status vocabulary maps to existing states: `running`, `ready`, `needs_fix`, `blocked` (plus `checking/fixing` when active).
- Missing tool = `skipped` with action hint; not a crash.
- Agent reads `vb ... --json` or `.vibe-backbone/status.json`; applies only safe fixes by default.

