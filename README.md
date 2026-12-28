# VibeBackbone

VibeBackbone (`rbalansag/vibe-backbone`) is the main starting point for building software, for non-developers and for people who vibe-code with AI.

A person describes what they want to build. VibeBackbone picks the best tech stack, sets up the project, adds safety rules, and gives the project a solid backbone so it stays secure and organized.

It also generates `VIBEBACKBONE.md`, `AGENTS.md`, and `llms.txt` so any AI coding tool can read the same guardrails.

## Packages

| Package | Purpose |
| --- | --- |
| `@rbalansag/vibe-backbone-rules` | Core `.mdc` rules (`01-scaffolding` … `05-telemetry`), domain overlays (`saas`, `e-commerce`, `logistics`, `gaming`), `AGENTS.md`/`llms.txt` templates, and a `manifest.json` |
| `@rbalansag/vibe-backbone-cli` | Project setup wizard, non-destructive `sync`, and CI `check` (binary: `vibe-backbone`) |
| `@rbalansag/vibe-backbone-sdk` | Runtime helpers: `createEnvValidator`, `trackTelemetryEvent` (+ offline queue), `getPromptContext` |

## Two tiers

1. **Machine guardrails** — granular `.mdc` rules injected only when matching files are open (layer boundaries, security/env, design tokens + WCAG AA, domain modeling, telemetry schema).
2. **Updatable distribution** — rules ship as versioned npm packages. `sync` refreshes `VIBEBACKBONE.md`; `check` fails CI when guardrails drift.

## Goal

Make project setup safe and simple for non-developers and for people vibe-coding with AI. The tool should pick the best tech stack for what the person wants to build, create the project, and keep security and structure in place from the start.

## Save to GitHub (for non-developers)

`vibe-backbone save` helps you save your project to GitHub without knowing git.

- It checks that `git` and GitHub CLI (`gh`) are ready.
- If this folder is not a git project yet, it sets it up.
- If there is no GitHub repo connected yet, it can create a private repo for you (after confirmation).
- If your project is already connected, it saves your changes and pushes them.
- It never force-pushes.

```bash
npx @rbalansag/vibe-backbone-cli save
npx @rbalansag/vibe-backbone-cli save --message "my first version"
```

## Quick start (non-developer)

1. Install Node.js 20+.
2. Run:

```bash
npx @rbalansag/vibe-backbone-cli new my-app
```

3. Describe your idea in plain language. VibeBackbone recommends a setup.
4. Go into your project and start:

```bash
cd my-app
npx @rbalansag/vibe-backbone-cli start
npx @rbalansag/vibe-backbone-cli run
```

Existing project? In that folder run:

```bash
npx @rbalansag/vibe-backbone-cli adopt
npx @rbalansag/vibe-backbone-cli start
```

Save to GitHub:

```bash
npx @rbalansag/vibe-backbone-cli save
```

Need help anytime:

```bash
npx @rbalansag/vibe-backbone-cli help
```

## Stacks and options

See [docs/STACKS.md](docs/STACKS.md) for available stacks, MVP vs Production options, and inclusions.

```bash
npx @rbalansag/vibe-backbone-cli stacks
```

## The CLI

```bash
npx @rbalansag/vibe-backbone-cli init my-app     # setup wizard
npx @rbalansag/vibe-backbone-cli init my-app --yes --describe "a booking app for my salon"  # non-interactive
npx @rbalansag/vibe-backbone-cli save             # save your work to GitHub (no git knowledge needed)
npx @rbalansag/vibe-backbone-cli sync            # update managed rules (custom rules untouched)
npx @rbalansag/vibe-backbone-cli check --ci      # exit 1 on missing/drifted rules
npx @rbalansag/vibe-backbone-cli doctor           # check if your project looks healthy
npx @rbalansag/vibe-backbone-cli release-note     # create a simple release note
```

Wizard flow: first describe what you want to build in plain language. VibeBackbone recommends a setup (platform, stack, structure, design) and explains why. You can accept it or choose manually. Manual choices: **platform** (Web, Mobile Cross-Platform, Native, Backend, Game) → **framework/language/engine** (Next.js, Nuxt, Static Website, Flutter, Expo, SwiftUI, Compose, Go, FastAPI, Rust Axum, Node.js API, Python Script, Node.js Script, Unity, Godot, WebGPU/Three.js) → **folder architecture** → **design system** → **domain overlay** → **telemetry / docker / git**.
Every prompt can be skipped with a flag (see `vibe-backbone init --help`), e.g.:

```bash
npx @rbalansag/vibe-backbone-cli init api --platform backend --stack go --arch layered --domain logistics --docker --yes
```

## Install

```bash
npm i -D @rbalansag/vibe-backbone-cli @rbalansag/vibe-backbone-rules
npm i @rbalansag/vibe-backbone-sdk zod
```

Or create a new project directly:

```bash
npx @rbalansag/vibe-backbone-cli init my-app
```

## Developing this monorepo

```bash
npm ci
npm run build            # compiles rules (dist/) and the SDK (tsc)
npm run rules:sync       # refresh generated guardrails
npm run rules:check      # same drift check CI runs
npm run change           # add a changeset
```

**Rule edits:** after changing anything in `packages/rules/src/`, run `npm run build` and run tests. CI checks build/tests.

## CI/CD

- `ci.yml` — on push/PR to `main`: `npm ci` → build → `vibe-backbone check --ci`.
- `release.yml` — Changesets action: opens a `chore(release): version packages` PR, or publishes all three packages (fixed versioning) to `npm.pkg.github.com` using `GITHUB_TOKEN` when that PR merges.

## License

MIT © rbalansag
