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
