import { spawnSync } from 'node:child_process';

const CHECKS = {
  'c-cli': [{ cmd: 'cc', args: ['--version'], name: 'C compiler (cc/gcc/clang)' }, { cmd: 'make', args: ['--version'], name: 'make' }],
  'cpp-cmake': [{ cmd: 'cmake', args: ['--version'], name: 'CMake' }, { cmd: 'c++', args: ['--version'], name: 'C++ compiler' }],
  'rust-cli': [{ cmd: 'cargo', args: ['--version'], name: 'cargo' }, { cmd: 'rustc', args: ['--version'], name: 'rustc' }],
  verilog: [{ cmd: 'iverilog', args: ['-V'], name: 'iverilog (Icarus Verilog)' }],
  'os-barebones': [{ cmd: 'cc', args: ['--version'], name: 'C compiler' }, { cmd: 'make', args: ['--version'], name: 'make' }],
};

export function checkToolchain(stack) {
  const checks = CHECKS[stack] || [];
  const missing = [];
  for (const c of checks) {
    const r = spawnSync('sh', ['-lc', `command -v ${c.cmd}`], { stdio: 'ignore' });
    if (r.status !== 0) missing.push(c);
  }
  return { stack, checks: checks.map(c => c.name), missing };
}
