import { execFileSync } from 'node:child_process';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';

const fixture = import.meta.dirname;
const root = path.resolve(fixture, '../../../javascript');
const { version } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
if (process.env.ORTOOLS_WASM_SKIP_PACKAGE_BUILD !== '1') {
  for (const script of ['pack:js', 'pack:solvers']) {
    execFileSync('npm', ['run', script], { cwd: root, stdio: 'inherit' });
  }
}

// Repacking keeps the version unchanged. Always exercise the new tarballs.
for (const name of ['or-tools-wasm', 'cp-sat-wasm', 'routing-wasm', '.package-lock.json']) {
  await rm(path.join(fixture, 'node_modules', name), { recursive: true, force: true });
}
execFileSync('npm', [
  'install', '--no-save', '--no-package-lock', '--no-audit', '--no-fund',
  path.join(root, 'build/javascript/lib', 'or-tools-wasm-' + version + '.tgz'),
  path.join(root, 'build/solver-packages/cp-sat.tgz'),
  path.join(root, 'build/solver-packages/routing.tgz'),
], { cwd: fixture, stdio: 'inherit' });
