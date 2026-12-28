import { spawnSync } from 'node:child_process';
import os from 'node:os';

const CHECKS = {
  'c-cli': [
    { cmd: 'cc', args: ['--version'], name: 'C compiler (cc/gcc/clang)', install: { darwin: 'xcode-select --install', linux: 'sudo apt-get update && sudo apt-get install -y build-essential' } },
    { cmd: 'make', args: ['--version'], name: 'make', install: { darwin: 'xcode-select --install', linux: 'sudo apt-get update && sudo apt-get install -y build-essential' } },
  ],
  'cpp-cmake': [
    { cmd: 'cmake', args: ['--version'], name: 'CMake', install: { darwin: 'brew install cmake', linux: 'sudo apt-get update && sudo apt-get install -y cmake' } },
    { cmd: 'c++', args: ['--version'], name: 'C++ compiler', install: { darwin: 'xcode-select --install', linux: 'sudo apt-get update && sudo apt-get install -y build-essential' } },
  ],
  'rust-cli': [
    { cmd: 'cargo', args: ['--version'], name: 'cargo', install: { darwin: 'curl https://sh.rustup.rs -sSf | sh', linux: 'curl https://sh.rustup.rs -sSf | sh' } },
  ],
  verilog: [
    { cmd: 'iverilog', args: ['-V'], name: 'iverilog', install: { darwin: 'brew install icarus-verilog', linux: 'sudo apt-get update && sudo apt-get install -y iverilog' } },
  ],
  'os-barebones': [
    { cmd: 'cc', args: ['--version'], name: 'C compiler', install: { darwin: 'xcode-select --install', linux: 'sudo apt-get update && sudo apt-get install -y build-essential' } },
    { cmd: 'qemu-system-x86_64', args: ['--version'], name: 'qemu (optional for boot)', optional: true, install: { darwin: 'brew install qemu', linux: 'sudo apt-get update && sudo apt-get install -y qemu-system-x86' } },
  ],
};

function hasCmd(cmd) {
  const r = spawnSync('sh', ['-lc', `command -v ${cmd}`], { stdio: 'ignore' });
  return r.status === 0;
}

export function checkToolchain(stack) {
  const checks = CHECKS[stack] || [];
  const platform = os.platform() === 'darwin' ? 'darwin' : 'linux';
  const missing = [];
  for (const c of checks) {
    if (!hasCmd(c.cmd)) missing.push({ ...c, installCmd: c.install?.[platform] || c.install?.linux || null, platform });
  }
  return { stack, checks: checks.map(c => c.name), missing };
}

export async function installMissingTools(stack, { dryRun = false } = {}) {
  const tc = checkToolchain(stack);
  const actions = [];
  for (const m of tc.missing.filter(x => !x.optional)) {
    if (!m.installCmd) { actions.push({ tool: m.name, status: 'manual', detail: `Install ${m.name} manually.` }); continue; }
    if (dryRun) { actions.push({ tool: m.name, status: 'suggested', detail: m.installCmd }); continue; }
    const r = spawnSync('sh', ['-lc', m.installCmd], { stdio: 'inherit' });
    actions.push({ tool: m.name, status: r.status === 0 ? 'installed' : 'failed', detail: m.installCmd });
  }
  return { toolchain: checkToolchain(stack), actions };
}
