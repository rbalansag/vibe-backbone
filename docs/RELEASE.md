# Release / Publish (VibeBackbone)

## Current state
- Release workflow: `.github/workflows/release.yml`
- Publish command: `npm run release` (builds, then publishes only when `NODE_AUTH_TOKEN`/`NPM_TOKEN` is set)
- Registry target: npmjs (`@rbalansag` scope)

## Blocked external steps
1. Add repo secret `NPM_TOKEN` (npm automation token with publish access).
2. Confirm npm scope/package ownership for `@rbalansag`.
3. Run a real publish (Changesets release PR merge or manual publish).
4. Verify:

```bash
npm view @rbalansag/vibe-backbone-cli version
npx @rbalansag/vibe-backbone-cli@latest --help
```

5. Smoke-test a fresh generated project with plain `npm install` (no GitHub Packages auth).

## Safe local checks

```bash
npm ci
npm run build
npm test --workspaces --if-present
npm pack --dry-run -w @rbalansag/vibe-backbone-cli
```

## Notes
- Do not publish secrets.
- Do not force-push release commits.
- If publish fails with auth/404, fix token/scope ownership first.
