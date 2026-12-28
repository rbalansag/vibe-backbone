# VibeBackbone Plans

Status: mixed — code-side MVP aligned; external blockers remain.

| Plan | Status | File |
|---|---|---|
| Autopilot + agent contract (start/run/fix/adopt, JSON schema, reports) | IMPLEMENTED (MVP) | `docs/AUTOPILOT_AGENT_CONTRACT_PLAN.md` |
| External/runtime remaining work (embeddings, daemon supervisor, deep gates, CI matrix, publish ops) | CODE-SIDE MVP / BLOCKED external validation | `docs/EXTERNAL_RUNTIME_PLAN.md` |
| Quality gates detail | CODE-SIDE MVP / BLOCKED external tool validation | `docs/QUALITY_GATES_PLAN.md` |
| Folder structure + indexing/RAG | CODE-SIDE MVP / BLOCKED deeper migration+embeddings validation | `docs/FOLDER_STRUCTURE_AND_INDEXING_PLAN.md` |
| Advanced systems track (build-your-own-x, opt-in) | CODE-SIDE MVP (opt-in) / BLOCKED external toolchains | `docs/ADVANCED_SYSTEMS_TRACK_PLAN.md` |
| No-LLM / lightweight improvements | PLANNED | `docs/NO_LLM_LIGHT_PLAN.md` |

## Implemented in this pass
- JSON envelope for init/save/help + agent command cards (`docs/AGENT_COMMANDS.md`).
- Supervisor hardening: `dev --background`, `stop`, PID/log tracking, `status` live worker health.
- Gate runner wired to `quality` with skip-on-missing-tool adapters (secrets/gitignore/gitleaks/semgrep/trivy/npm scripts) + basic systems build checks.
- Embeddings opt-in plumbing: `index/map --embeddings` provider path (none/ollama/openai-compatible), hash-cached embedding records; default no network.
- Adopt structure drift report (no file moves).
- CI smoke expanded (adopt/start) + ubuntu-available template matrix (incl. systems starters).
- Per-stack recipes + BYOX map (`docs/BUILD_YOUR_OWN_X_MAP.md`).
- Advanced systems starters (opt-in): `c-cli`, `cpp-cmake`, `rust-cli`, `verilog`, `os-barebones`; toolchain detect + `--install-tools` opt-in; run/build/index support.
- Human CLI output now shows consistent `Next:` / `Learn more:` actions (JSON already had `next/learn`).
- Gate policy config support (`.vibe-backbone/gates.json`) + optional `osv-scanner`/`npm audit` adapters.
- Indexer now parses C/C++/Verilog/ASM/CMake files and basic symbols.
- Release workflow fixed (changesets action v1 for CLI v2).

## External blockers (not completed)
- npm publish: skipped by request; needs `NPM_TOKEN` + `@rbalansag` scope ownership + real publish verification.
- Deep gates: gitleaks/semgrep/trivy/osv/zap binaries + mobile/native/game toolchains.
- Embeddings: real model/provider runtime/credentials and semantic-quality validation.
- CI full matrix: mobile/native/game runners/toolchains (Expo iOS/Android, Flutter, SwiftUI/Xcode, Unity, Godot desktop/mobile).
- Systems toolchains: QEMU/cross-compilers, iverilog/verilator, browser/ML/AR SDKs, GUI libs as needed.
- Structure migration: no auto-move for existing projects (by design).

## Branches
- `main` only.
