# VibeBackbone Advanced Systems Track Plan

Status: **CODE-SIDE MVP (opt-in, 2026-12-28)**  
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
- Toolchain install is explicit opt-in only (`--install-tools`); no hidden installs.

## Build-your-own-x coverage target

| Category | Status now | Starter stack(s) in VibeBackbone | Notes |
|---|---|---|---|
| 3D Renderer | supported/starter | `cpp-cmake`, `webgpu`, `pygame` | Native graphics libs are external. |
| AI Model | starter | `python-script`, `fastapi` | No ML/GPU scaffold. |
| Augmented Reality | starter | `expo`, `swiftui`, `compose` | No ARKit/ARCore scaffold. |
| BitTorrent Client | starter | `go`, `rust-cli`, `node-script`, `python-script` | Protocol implementation is user code. |
| Blockchain/Crypto | starter | `go`, `rust-cli`, `node-api`, `python-script` | Starter only. |
| Bot | starter | `python-script`, `node-script`, `go` | No bot framework prewired. |
| Command-Line Tool | starter | `go`, `rust-cli`, `python-script`, `node-script` | Starter only. |
| Database | starter | `c-cli`, `cpp-cmake`, `rust-cli`, `go` | Storage engine is user code. |
| Distributed System | starter | `go`, `rust-cli`, `node-api`, `python-script` | Starter only. |
| Docker | starter | `go`, `c-cli`, `rust-cli` | Linux namespace/runtime toolchain external. |
| Emulator/VM | starter | `c-cli`, `rust-cli` | Systems toolchain external. |
| Front-end Framework / Library | starter | `node-script`, `nextjs`, `nuxt` | JS/TS starter. |
| Game | supported | `pygame`, `webgpu`, `godot`, `unity` | Existing game starters. |
| Git | starter | `go`, `rust-cli`, `python-script` | Starter only. |
| Memory Allocator | starter | `c-cli` | C toolchain required. |
| Network Stack | starter | `c-cli`, `rust-cli` | Low-level networking setup external. |
| Neural Network | starter | `python-script` | No ML framework scaffold. |
| Operating System | starter (experimental) | `os-barebones`, `c-cli` | Bootloader/cross-compiler/QEMU external. |
| Physics Engine | starter | `cpp-cmake`, `c-cli`, `webgpu` | Engine code is user code. |
| Processor | starter | `verilog` | iverilog/verilator toolchain external. |
| Programming Language | starter | `go`, `rust-cli`, `python-script`, `node-script` | Starter only. |
| Regex Engine | starter | `go`, `rust-cli`, `python-script`, `node-script` | Starter only. |
| Shell | starter | `c-cli`, `rust-cli`, `go` | Starter only. |
| Template Engine | starter | `node-script`, `python-script`, `go`, `rust-cli` | Starter only. |
| Text Editor | starter | `c-cli`, `cpp-cmake`, `rust-cli` | TUI/GUI libs external. |
| Visual Recognition System | starter | `python-script` | CV/ML deps external. |
| Voxel Engine | starter | `webgpu`, `unity`, `godot` | Engine code is user code. |
| Web Browser | starter | `cpp-cmake`, `rust-cli` | Browser engine libs/toolchain external. |
| Web Server | supported | `node-api`, `fastapi`, `go`, `rust-axum` | Existing backend starters. |

## What shipped (code-side)
- S1 Catalog/routing (MVP): `systems` platform + advanced stacks in catalog; `vb stacks --advanced --json` includes BYOX map; docs map added.
- S2 Systems starter templates: `c-cli`, `cpp-cmake`, `rust-cli`, `verilog`, `os-barebones` (experimental).
- S3 Toolchain detection + doctor: `lib/toolchains.js`; `doctor/start/fix` report missing tools and install commands; `--install-tools` attempts install (opt-in).
- S4 Run/build/gates (MVP): run/build detection for make/cmake/cargo/verilog; gate runner includes make/cmake/cargo checks.
- S5 Index/map (MVP): indexer parses C/C++/Rust/Verilog/ASM extensions + basic symbol regex.
- S6 CI/docs (MVP): template matrix includes c-cli/cpp-cmake/rust-cli/verilog (ubuntu-available).

## Still left
- Add explicit `--track` UX and richer per-category `vb new` recipes (optional; platform+stack already works).
- Better starter READMEs/commands for OS boot (qemu/cross-compiler), emulator, browser, DB.
- Deeper gate adapters per systems stack (tests/lint/sanitizers/format).
- Deeper symbol parsing/graph for C/C++/Rust/Verilog.
- Real toolchain validation on machines with required tools (qemu, verilator/iverilog, cross-compilers, GUI/ML SDKs).

## Safety / scope
- No hidden toolchain install. Only explicit `--install-tools`.
- No destructive setup.
- Experimental systems templates marked experimental.
- Default vibe-coder onboarding unchanged.
