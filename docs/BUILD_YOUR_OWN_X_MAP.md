# Build-Your-Own-X Map (VibeBackbone)

Status: **code-side starters mapped** (2026-12-28). Default vibe-coder flow stays simple; advanced track is opt-in.

Update: systems starters added (`c-cli`, `cpp-cmake`, `rust-cli`, `verilog`, `os-barebones`). Every category now has a starter in this codebase; some still need external toolchains to build/run.

Legend:
- **supported**: starter/template exists and fits well
- **starter**: can start with an existing VibeBackbone stack (you build the system)
- **planned**: needs new systems template/toolchain support

| Category | Status | Start with (today/planned) | Notes |
|---|---|---|---|
| 3D Renderer | supported | `vb new my-renderer --platform systems --stack cpp-cmake --yes` | C++/WebGPU starters. |
| AI Model | starter | `vb new my-ai --platform backend --stack python-script --yes` | Python starter; no ML/GPU scaffold. |
| Augmented Reality | starter | `vb new my-ar --platform mobile --stack expo --yes` | Mobile starter; no ARKit/ARCore scaffold. |
| BitTorrent Client | starter | `vb new my-torrent --platform backend --stack go --yes` | Systems/script starter. |
| Blockchain / Cryptocurrency | starter | `vb new my-chain --platform backend --stack go --yes` | Backend starter. |
| Bot | starter | `vb new my-bot --platform backend --stack python-script --yes` | Starter only. |
| Command-Line Tool | starter | `vb new my-cli --platform backend --stack go --yes` | Go/Rust/Python/Node starters. |
| Database | starter | `vb new my-db --platform systems --stack c-cli --yes` | Systems starter. |
| Distributed System | starter | `vb new my-system --platform backend --stack go --yes` | Starter only. |
| Docker | starter | `vb new my-docker --platform backend --stack go --yes` | Go/C starter (toolchain required). |
| Emulator / VM | starter | `vb new my-vm --platform systems --stack rust-cli --yes` | Rust/C starter. |
| Front-end Framework / Library | starter | `vb new my-lib --platform backend --stack node-script --yes` | JS/TS starter. |
| Game | supported | `vb new my-game --platform game --stack pygame --yes` | Game starters exist. |
| Git | starter | `vb new my-git --platform backend --stack go --yes` | Starter only. |
| Memory Allocator | starter | `vb new my-alloc --platform systems --stack c-cli --yes` | C starter. |
| Network Stack | starter | `vb new my-net --platform systems --stack c-cli --yes` | C/Rust starter. |
| Neural Network | starter | `vb new my-nn --platform backend --stack python-script --yes` | No ML framework scaffold. |
| Operating System | starter | `vb new my-os --platform systems --stack os-barebones --yes` | Experimental barebones starter; boot/qemu toolchain external. |
| Physics Engine | starter | `vb new my-physics --platform game --stack webgpu --yes` | Partial; C++ planned. |
| Processor | starter | `vb new my-cpu --platform systems --stack verilog --yes` | Verilog starter; iverilog/verilator external. |
| Programming Language | starter | `vb new my-lang --platform backend --stack go --yes` | Starter only. |
| Regex Engine | starter | `vb new my-regex --platform backend --stack go --yes` | Starter only. |
| Shell | starter | `vb new my-shell --platform backend --stack go --yes` | Partial; C template planned. |
| Template Engine | starter | `vb new my-template --platform backend --stack node-script --yes` | Starter only. |
| Text Editor | starter | `vb new my-editor --platform backend --stack go --yes` | Partial; TUI/GUI template planned. |
| Visual Recognition System | starter | `vb new my-vision --platform backend --stack python-script --yes` | No CV/ML scaffold. |
| Voxel Engine | starter | `vb new my-voxel --platform game --stack webgpu --yes` | No voxel engine scaffold. |
| Web Browser | starter | `vb new my-browser --platform systems --stack cpp-cmake --yes` | C++/Rust starter; browser engine libs external. |
| Web Server | supported | `vb new my-api --platform backend --stack node-api --yes` | Backend starters exist. |

## Rule
Do not claim “all supported” until systems templates + toolchain checks + run/build/quality adapters exist and are tested.
