Status: **HOLD (paused)** — see `docs/EXTERNAL_RUNTIME_PLAN.md` for remaining external/runtime work.

# VibeBackbone Folder Structure + Indexing/RAG Plan

Purpose: make generated projects easy for AI agents to navigate fast. Good structure + local index = `vb map` can jump to the right files without scanning everything.

## Why this matters
- Vibe coder asks for changes in plain language.
- Agent must find the right file quickly.
- Feature/domain-first structure gives predictable locations.
- Index/RAG gives fast lookup over those locations.

## Sources (research)
- React Native app architecture (user-provided): https://heyneuron.com/en/blog/react-native-app-architecture-guide-2026
- Bulletproof React project structure (feature-based, no cross-feature imports, unidirectional flow): https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md
- React feature-structure guidance: https://reactfield.dev/project-standards https://www.fachalik.my.id/blog/frontend-folder-structure
- Next.js App Router + project structure: https://nextjs.org/docs/app/getting-started/project-structure https://feature-sliced.design/docs/guides/tech/with-nextjs
- FastAPI/domain modular structure: https://fastapi-patterns.com/core-architecture-routing-patterns/modular-router-organization/how-to-structure-large-fastapi-projects-for-scale/ https://www.zestminds.com/blog/fastapi-project-structure/

## Rules (all stacks)
1. Group by feature/domain first, not by file type only.
2. One-way imports: shared -> features/domain -> app/routes.
3. No cross-feature imports (compose at app/route level).
4. Route/entry files stay thin (wire only).
5. Shared code only when used by 2+ features.
6. Every feature has a public entry (`index.ts`/module export) only when useful; prefer direct files when barrels hurt tooling.
7. Names match product language (billing, auth, chat), not technical junk.

## Preset folder structures

### Web (Next.js/React)
```text
src/
  app/                # routes/layouts only (thin)
  features/           # feature modules
    <feature>/
      components/
      hooks/
      api/
      types/
      utils/
  components/         # shared UI
  hooks/              # shared hooks
  lib/                # api client, config helpers
  types/              # shared types
  utils/              # shared utils
```

### Web (Nuxt/Vue)
```text
app/ or pages/        # routes
components/           # shared
composables/          # shared
features/
  <feature>/
    components/
    composables/
    api/
    types/
```

### Backend (FastAPI / Python service)
```text
app/
  main.py             # app factory/wiring
  core/               # config, db, security, logging (no domain imports)
  features/ (or modules/)
    <domain>/
      router.py       # thin HTTP
      schemas.py
      models.py
      service.py      # business logic
      dependencies.py
  tests/
```

### Backend (Node API TS)
```text
src/
  app/                # server/bootstrap
  routes/             # thin routes
  features/
    <domain>/
      controller.ts
      service.ts
      schema.ts
      repo.ts
      types.ts
  shared/
```

### Mobile (Expo/React Native)
```text
src/
  app/                # screens/routes (Expo Router)
  features/
    <feature>/
      components/
      hooks/
      api/
      types/
  components/         # shared UI
  hooks/
  lib/
  theme/
```

### Mobile (Flutter)
```text
lib/
  app/
  features/
    <feature>/
      presentation/
      domain/
      data/
  shared/
```

### Game (pygame)
```text
game/
  main.py
  core/               # loop/config/assets/save
  features/           # player, combat, map, inventory
  assets/
  tests/
```

## Indexing / RAG design (local)

### Index output (`.vibe-backbone/index/`)
- `files.json` — file path, kind, feature, size, hash, summary.
- `symbols.json` — functions/classes/components/endpoints, file, line.
- `routes.json` — route/screen/command -> file.
- `graph.json` — imports/dependencies (feature boundaries).
- `search.jsonl` or sqlite — keyword chunks for fast text lookup.
- `embeddings.db` (optional) — semantic vectors for natural-language lookup.

### What gets indexed
- Entry points (`main`, `app`, routes, screens).
- Features/domains and their public files.
- Exports/symbols/components/endpoints.
- Env vars, scripts/commands, config.
- Tests mapped to source feature.

### How lookup works (`vb map --json "<ask>"`)
1. Detect intent (UI, API, data, config, test, bug).
2. Query symbol index + keyword index (+ embeddings if available).
3. Boost matches by feature name, route, entry point, recent edits.
4. Return top files with reason.

Example output:
```json
{
  "query": "add login button",
  "matches": [
    {"path":"src/features/auth/components/LoginForm.tsx","reason":"auth feature + login symbol","score":0.98},
    {"path":"src/app/login/page.tsx","reason":"login route","score":0.91}
  ]
}
```

### Update strategy
- Full index on `vb new`.
- Incremental on file save (hash changed files only).
- Rebuild graph when imports/routes change.
- Background worker, low priority.

### Agent rules
- Agent runs `vb map --json` before broad file scanning.
- Agent reads top 1-5 matches, not whole repo.
- If index missing/stale, run `vb index` (or supervisor rebuilds).

## Vibe-coder visibility
- Hidden by default.
- Plain status only: “Finding the right place…” / “Ready”.
- Debug only: `vb map --details`, `vb status --details`.

## MVP alignment (2026-12-28)
Shipped: index v1 (`.vibe-backbone/index/index.json`) with files/symbols/routes/counts, mtime/size/hash incremental reuse, local cosine scoring; `vb map --json` returns ranked matches; `start/fix/adopt` build/refresh index.

Adjustments:
- Treat current single-file `index.json` as v1 baseline. Multi-file split (`files.json/symbols.json/...`) only if measured needed.
- Keep `vb map --json` `matches` compatible; add envelope fields without breaking existing consumers.
- `adopt` detects/indexes existing structure but must not auto-migrate/move user files.
- Structure presets apply to `new` projects and optional future `scaffold feature` command; not forced on adopted repos.

