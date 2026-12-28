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

## Build-your-own-x starters (advanced, opt-in)

Use `vb stacks --advanced` to see them.

### C (memory allocator / shell / db / emulator starter)
```bash
vb new my-c-tool --platform systems --stack c-cli --yes
cd my-c-tool && vb start --install-tools
make run
```

### C++ (renderer / physics / browser / editor starter)
```bash
vb new my-cpp-app --platform systems --stack cpp-cmake --yes
cd my-cpp-app && vb start --install-tools
cmake -S . -B build && cmake --build build
```

### Rust CLI/systems
```bash
vb new my-rust-tool --platform systems --stack rust-cli --yes
cd my-rust-tool && vb start --install-tools
cargo run
```

### Verilog (processor/FPGA starter)
```bash
vb new my-cpu --platform systems --stack verilog --yes
cd my-cpu && vb start --install-tools
make sim
```

### OS barebones (experimental)
```bash
vb new my-os --platform systems --stack os-barebones --yes
cd my-os && vb doctor
```
Needs cross-compiler/QEMU/boot tooling (external).
