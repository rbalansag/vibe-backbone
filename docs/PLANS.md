# VibeBackbone Plans

Status: mixed — MVP slices implemented; external blockers remain.

| Plan | Status | File |
|---|---|---|
| Autopilot + agent contract (start/run/fix/adopt, JSON schema, reports) | IMPLEMENTED (MVP) | `docs/AUTOPILOT_AGENT_CONTRACT_PLAN.md` |
| External/runtime remaining work (embeddings, daemon supervisor, deep gates, CI matrix, publish ops) | IMPLEMENTED (MVP, code-side) / BLOCKED external validation | `docs/EXTERNAL_RUNTIME_PLAN.md` |
| Quality gates detail | IMPLEMENTED (MVP gate runner/adapters) / BLOCKED deep tool/runtime matrix | `docs/QUALITY_GATES_PLAN.md` |
| Folder structure + indexing/RAG | IMPLEMENTED (MVP drift report + index v1) / HOLD for deeper migration tooling | `docs/FOLDER_STRUCTURE_AND_INDEXING_PLAN.md` |

## External blockers (not completed)
- npm publish: needs `NPM_TOKEN` + `@rbalansag` scope ownership + real publish verification.
- Deep gate validation: needs Gitleaks/Semgrep/Trivy/OSV/ZAP installed and mobile/native/game toolchains.
- Embeddings: provider interface exists; real semantic provider/model runtime/credentials not configured/validated.
- Full CI matrix: workflow added; full toolchain/mobile/native/game runners not available here.

Notes:
- Core MVP slices are on `main`.
- Append new findings to the relevant plan file.
