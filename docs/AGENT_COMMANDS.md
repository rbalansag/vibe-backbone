# Agent Command Cards

Machine-first commands for coding agents. Use `--json` where supported.

## Detect / fix
```bash
vb start --json
vb start --install-tools --json
vb fix --json
vb doctor --json
vb doctor --install-tools --json
vb check --json
```

## Existing project
```bash
vb adopt --json
vb start --json
```

## Find code fast
```bash
vb map "where is env config" --json
vb index --json
```

## Run / build / quality
```bash
vb run --once --json
vb quality --json
vb quality --install-tools --json
vb build --json
vb stop --json
```

## Status / tools
```bash
vb status --json
vb tools --json
vb tools --install --gates --json
cat .vibe-backbone/status.json
```

## JSON envelope
```json
{
  "ok": true,
  "command": "start",
  "state": "ready|needs_fix|blocked|running",
  "summary": "...",
  "issues": [],
  "actions": [],
  "artifacts": [],
  "next": [],
  "learn": []
}
```
