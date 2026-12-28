# VibeBackbone Recipes (short)

Default: don't read this first. Run `vb start` and follow the next step.

## New project
1. `npx @rbalansag/vibe-backbone-cli new my-app`
2. Describe your idea in plain language.
3. `cd my-app && vb start`
4. `vb run`

## Existing project
1. `cd my-project`
2. `vb adopt`
3. `vb start`
4. `vb run`

## Something is broken
1. `vb start` (auto-fixes safe issues)
2. If still broken: `vb doctor --json` (for agents) or `vb doctor` (for humans)
3. `vb fix`

## Save to GitHub
1. `vb save`

## Deploy
1. `vb deploy`
2. Follow the stack guide.

## For coding agents
- Use `--json` for machine-readable output.
- Use `vb map "<question>"` before scanning files.
- Read `.vibe-backbone/status.json` for current state.
- Use `vb quality --json` and `vb build --json` for checks/build.

## Per-stack quick recipes

### Next.js / Nuxt
- Create: `vb new my-web --platform web --stack nextjs --yes`
- Run: `vb run` (or `npm run dev`)
- Fix: `vb start`
- Deploy: `vb deploy`

### FastAPI
- Create: `vb new my-api --platform backend --stack fastapi --yes`
- Run: `uvicorn app.main:app --reload`
- Fix: `vb start`

### Node API / script
- Create: `vb new my-api --platform backend --stack node-api --yes`
- Run: `npm run dev`
- Fix: `vb start`

### Python script / pygame
- Create: `vb new my-game --platform game --stack pygame --yes`
- Run: `python -m game.main` (or project run command)
- Fix: `vb start`

### Go / Rust
- Create: `vb new my-api --platform backend --stack go --yes`
- Run: `go run ./cmd/server` / `cargo run`
- Fix: `vb start`
