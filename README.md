# VibeBackbone

**Describe what you want. VibeBackbone sets it up, checks it, and keeps it safe.**

VibeBackbone is an agent-first CLI for vibe coders, coding agents, and developers. It picks a good stack, creates the project, adds guardrails, and gives you simple commands to fix, run, and ship.

- For vibe coders: plain-language setup, safe auto-fix, one next step.
- For coding agents: `--json` output, project index/map, status reports, stable commands.
- For real developers: explicit flags, no hidden destructive actions, normal project files.

No star graph. No fluff. Just the tool.

## Start here

| Your situation | Command | What happens |
|---|---|---|
| I have an idea | `npx @rbalansag/vibe-backbone-cli new my-app` | Recommends a stack, creates the project, adds guardrails/skills/index |
| I already have a project | `npx @rbalansag/vibe-backbone-cli adopt` | Adds VibeBackbone safely (no overwrites), detects stack, builds index/skills |
| Something is broken | `npx @rbalansag/vibe-backbone-cli start` | Checks and applies safe fixes automatically, shows next step |
| I want to run it | `npx @rbalansag/vibe-backbone-cli run` | Runs the project (dev supervisor) |
| I want to save to GitHub | `npx @rbalansag/vibe-backbone-cli save` | Saves work with git/GitHub CLI (never force-push) |

## Quick start (vibe coder)

1. Install Node.js 20+.
2. Create a project:

```bash
npx @rbalansag/vibe-backbone-cli new my-app
```

3. Describe your idea in plain language when asked.
4. Go in and start:

```bash
cd my-app
npx @rbalansag/vibe-backbone-cli start
npx @rbalansag/vibe-backbone-cli run
```

`start` checks the project and applies safe fixes by default (for example: missing `.env` bootstrap, missing index/skills, guardrail sync). It tells you the next step.

## Existing project

Run this inside your project folder:

```bash
npx @rbalansag/vibe-backbone-cli adopt
npx @rbalansag/vibe-backbone-cli start
```

`adopt` is safe by default:
- creates missing VibeBackbone files only
- never overwrites existing source files
- never overwrites an existing `.env`
- detects stack with confidence and reports what it changed/skipped

## What VibeBackbone creates

- `VIBEBACKBONE.md` — guardrails for any coding agent
- `AGENTS.md` and `llms.txt` — agent instructions/context
- `vibe-backbone.config.json` — project setup
- `.vibe-backbone/` — local state (`status.json`), skills, index, reports, logs
- `.env` from `.env.example` when missing (safe bootstrap)

## Commands

Vibe-coder commands:

```bash
vb start                 # check + auto-fix safe issues
vb run                   # run project
vb fix                   # apply safe fixes
vb adopt                 # add to existing project (no overwrites)
vb new my-app            # create new project
vb save                  # save to GitHub
```

More commands:

```bash
vb check [--ci] [--json]         # check guardrails/env
vb doctor [--fix] [--json]       # full health check
vb status [--json]               # machine-readable status
vb map "where is auth" [--json]  # find relevant files fast
vb index [--json]                # rebuild local index
vb skills [sync|list] [--json]   # install/show skills preset
vb quality [--json]              # quick quality/security checks
vb build [--background] [--json] # production build
vb deploy                        # deploy guide
vb stacks [--json]               # available stacks/options
vb update [--json]               # update VibeBackbone in project
vb help [--json]                 # help
```

## For coding agents

Use JSON and local state instead of scanning blindly:

```bash
vb start --json
vb status --json
vb map "env config" --json
vb doctor --json
vb quality --json
```

- Read `.vibe-backbone/status.json` for current state.
- Use `.vibe-backbone/index/index.json` and `vb map` for fast lookup.
- Skills are installed to `.vibe-backbone/skills/` and `.agents/skills/`.
- Commands return machine-readable fields (`ok, command, state, summary, issues, actions, artifacts, next, learn`).

## Safe by default

Auto-applied (safe):
- create `.env` from `.env.example` only when `.env` is missing
- sync missing/outdated guardrails
- create/update local index and skills state
- create missing VibeBackbone files during `adopt`

Not auto-applied:
- overwrite source files
- overwrite existing `.env`
- force git actions / force-push
- install dependencies or run long tasks unless you ask

## Stacks

See [docs/STACKS.md](docs/STACKS.md) for supported stacks and MVP/Production options.

Supported now includes web (Next.js, Nuxt, static), backend/scripts (FastAPI, Python script, Node API/script, Go, Rust Axum), mobile (Expo, Flutter, SwiftUI, Compose), and game (Unity, Godot, WebGPU/Three.js, pygame).

## Recipes

Short, optional guides: [docs/RECIPES.md](docs/RECIPES.md). Default flow is still: `start` -> `run`.

## Packages

| Package | Purpose |
| --- | --- |
| `@rbalansag/vibe-backbone-cli` | CLI (`vibe-backbone` / `vb`) |
| `@rbalansag/vibe-backbone-rules` | Guardrails, templates, manifest |
| `@rbalansag/vibe-backbone-sdk` | Runtime helpers (env/telemetry/prompt context) |

## Development (this repo)

```bash
npm ci
npm run build
npm run rules:sync
npm run rules:check
npm test --workspaces --if-present
```

## License

MIT © rbalansag
