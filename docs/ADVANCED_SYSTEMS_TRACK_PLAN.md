# VibeBackbone Advanced Systems Track Plan (HOLD)

Status: **HOLD (planned)**
Date: 2026-12-28
Owner: vibe-backbone

## Goal
Support "build-your-own-x" style advanced projects (systems/low-level/tools) without making the default vibe-coder flow complex.

Default stays simple. Advanced track is opt-in.

## Product rule
- Vibe coder default: plain-language `vb new/start/run/fix` with recommended web/app/backend/game stacks.
- Advanced users: can choose systems track explicitly.
- Never force systems toolchains on normal users.
- Missing toolchain => clear blocked message + install hint + next command.

## Build-your-own-x coverage target

| Category | Track | Starter stack (planned) | Status now |
|---|---|---|---|
| 3D Renderer | advanced/graphics | C++ (CMake) + optional webgpu starter | webgpu starter exists |
| AI Model | app/advanced | python-script/fastapi | starter exists (no ML deps) |
| Augmented Reality | advanced/mobile | expo/swiftui/compose + AR recipe | mobile starter exists |
| BitTorrent Client | advanced/network | go/rust/python/node | starters exist |
| Blockchain/Crypto | advanced/network | go/rust/python/node | starters exist |
| Bot | app | python/node/go | starters exist |
| Command-Line Tool | app/advanced | go/rust/python/node | starters exist |
| Database | advanced/systems | c/cpp/rust/go | go/rust exist |
| Distributed System | advanced/backend | go/rust/node/python | starters exist |
| Docker | advanced/systems | go/c | go exists |
| Emulator/VM | advanced/systems | c/rust | not scaffolded |
| Front-end Framework/Library | app/web | node/next/nuxt | starters exist |
| Game | game | pygame/godot/unity/webgpu | starters exist |
| Git | advanced/tools | go/rust/python | starters exist |
| Memory Allocator | advanced/systems | c | not scaffolded |
| Network Stack | advanced/systems | c/rust | not scaffolded |
| Neural Network | app/advanced | python-script | starter exists |
| OS | advanced/systems | c/asm/rust | not scaffolded |
| Physics Engine | advanced/game | c/cpp/rust/js | partial |
| Processor | advanced/hardware | verilog | not scaffolded |
| Programming Language | advanced/tools | go/rust/python/node | starters exist |
| Regex Engine | advanced/tools | go/rust/python/node | starters exist |
| Shell | advanced/systems | c/rust/go | partial |
| Template Engine | app/advanced | node/python/go/rust | starters exist |
| Text Editor | advanced/tools | c/rust/go | partial |
| Visual Recognition System | app/advanced | python-script | starter exists |
| Voxel Engine | advanced/graphics | cpp/webgpu | webgpu exists |
| Web Browser | advanced/systems | cpp/rust | not scaffolded |
| Web Server | app/backend | node-api/fastapi/go/rust-axum | starters exist |

## UX design (keep simple)

### Default (vibe coder)
- `vb new` / `vb start` unchanged.
- No systems toolchain noise.

### Advanced (opt-in)
- `vb stacks --advanced` shows systems/low-level tracks.
- `vb new my-os --track systems --stack c-kernel --yes` (example).
- `vb recipes --track build-your-own-x` (or docs index) shows build-your-own-x mapping.
- `doctor/start` only checks advanced toolchains when project track is systems/advanced.

## Implementation slices (when resumed)

### S1 — Catalog + routing
- Add track metadata: `simple` (default) vs `advanced`.
- Add build-your-own-x category map (docs + machine-readable JSON).
- Keep default help/stacks focused on simple tracks; advanced behind flag.

Acceptance:
- Default `vb help`/`vb stacks` unchanged for normal users.
- `vb stacks --advanced --json` lists advanced tracks.

### S2 — Systems starter templates
- Add minimal templates: `c-cli`, `cpp-cmake`, `rust-cli` (if distinct), `c-kernel-barebones` (experimental), `verilog-blinky`.
- Each template includes README/run/build/test commands and toolchain requirements.

Acceptance:
- `vb new` can scaffold each template with `--yes`.
- Generated project has clear run/build command.

### S3 — Toolchain detection + doctor
- Detect required tools by stack (gcc/clang/make/cmake/qemu/nasm/verilator/cargo/go/python/node).
- `doctor/start` returns blocked + install hint + next command.

Acceptance:
- Missing tool gives actionable message, no crash.

### S4 — Run/build/quality adapters
- Add command adapters for make/cmake/cargo/go/python/node/verilator.
- Gate runner supports systems stack scripts/checks.

Acceptance:
- `vb run --once --json` reports correct command or blocked reason.
- `vb quality --json` skips unavailable tools.

### S5 — Index/map support
- Parse/index `.c .h .cpp .hpp .rs .go .py .js .ts .v .sv .asm .s`.
- Improve symbol extraction for C/C++/Rust/Verilog.

Acceptance:
- `vb map` finds main/kernel/parser/render symbols in sample systems projects.

### S6 — CI/docs
- Add matrix smoke for available ubuntu toolchains (c/cpp/rust/go/python/node).
- Add build-your-own-x recipe index mapped to VibeBackbone commands.

Acceptance:
- Ubuntu-available systems starters smoke in CI.
- Docs show “simple by default, advanced optional”.

## Safety / scope
- No auto-install of system toolchains.
- No destructive setup.
- Experimental systems templates marked experimental.
- Do not degrade default vibe-coder onboarding.
