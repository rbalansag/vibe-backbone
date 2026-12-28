# VibeBackbone Plans

Status: mixed — code-side MVP aligned; external blockers remain.

| Plan | Status | File |
|---|---|---|
| Autopilot + agent contract (start/run/fix/adopt, JSON schema, reports) | IMPLEMENTED (MVP) | `docs/AUTOPILOT_AGENT_CONTRACT_PLAN.md` |
| External/runtime remaining work (embeddings, daemon supervisor, deep gates, CI matrix, publish ops) | CODE-SIDE MVP / BLOCKED external validation | `docs/EXTERNAL_RUNTIME_PLAN.md` |
| Quality gates detail | CODE-SIDE MVP / BLOCKED external tool validation | `docs/QUALITY_GATES_PLAN.md` |
| Folder structure + indexing/RAG | CODE-SIDE MVP / BLOCKED deeper migration+embeddings validation | `docs/FOLDER_STRUCTURE_AND_INDEXING_PLAN.md` |
| Advanced systems track (build-your-own-x, opt-in) | HOLD (planned) | `docs/ADVANCED_SYSTEMS_TRACK_PLAN.md` |

## Implemented in this pass
- JSON envelope for init/save/help + agent command cards (`docs/AGENT_COMMANDS.md`).
- Supervisor hardening: `dev --background`, `stop`, PID/log tracking, `status` live worker health.
- Gate runner wired to `quality` with skip-on-missing-tool adapters (secrets/gitignore/gitleaks/semgrep/trivy/npm scripts).
- Embeddings opt-in plumbing: `index/map --embeddings` provider path (none/ollama/openai-compatible), hash-cached embedding records; default no network.
- Adopt structure drift report (no file moves).
- CI smoke expanded (adopt/start) + ubuntu-available template matrix.
- Per-stack recipes.

## External blockers (not completed)
- npm publish: skipped by request; needs `NPM_TOKEN` + `@rbalansag` scope ownership + real publish verification.
- Deep gates: gitleaks/semgrep/trivy/osv/zap binaries + mobile/native/game toolchains.
- Embeddings: real model/provider runtime/credentials and semantic-quality validation.
- CI full matrix: mobile/native/game runners/toolchains (Expo iOS/Android, Flutter, SwiftUI/Xcode, Unity, Godot desktop/mobile).
- Structure migration: no auto-move for existing projects (by design).

## Branches
- `main` only.
