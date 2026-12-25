import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(new URL('../javascript/package.json', import.meta.url));
const { build, transform } = require('esbuild');
const root = path.resolve(import.meta.dirname, '../javascript');
const output = path.join(root, 'build/javascript/workerd');
const manifest = require('./package.json');
await rm(output, { recursive: true, force: true });
await mkdir(path.join(output, 'runtime'), { recursive: true });

// Keep the public API identical. Each entry imports only its own runtime;
// CP-SAT and RCPSP share one instance, as do Knapsack and MPSolver.
async function buildEntry(entry) {
  await build({
    entryPoints: [path.join(root, 'lib', entry + '.ts')],
    outdir: output,
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    define: { 'globalThis.crossOriginIsolated': 'false', __ORTOOLS_WORKERD__: 'true' },
    minifySyntax: true,
    plugins: [{
      name: 'workerd-runtime',
      setup(context) {
        context.onResolve({ filter: /\/(runtime_loader|runtime\/[^/]+)\.js$/ }, ({ path: specifier }) => ({
          path: './' + specifier.match(/(runtime_loader|runtime\/[^/]+)\.js$/)[0],
          external: true,
        }));
      },
    }],
  });
}
for (const entry of Object.values(manifest.exports)) {
  if (entry.workerd) await buildEntry(path.basename(entry.workerd, '.js'));
}

const loader = await readFile(path.join(root, 'lib/runtime_loader_workerd.ts'), 'utf8');
await writeFile(path.join(output, 'runtime_loader.js'), (await transform(loader, { loader: 'ts', format: 'esm' })).code);

for (const file of await readdir(path.join(root, 'lib/runtime'))) {
  if (!file.endsWith('.ts')) continue;
  const name = path.basename(file, '.ts');
  const runtime = name + '_runtime';
  const source = await readFile(path.join(root, 'lib/runtime', file), 'utf8');
  const load = source.match(/export const (load\w*Runtime) = /)?.[1];
  if (!load) throw new Error('Missing runtime export in ' + file);

  // workerd accepts compiled modules, not WASM bytes or URLs. Replace only
  // Emscripten's instantiation step, retaining its imports and initialization.
  const glue = await readFile(path.join(output, '../wasm', runtime + '.js'), 'utf8');
  const instantiate = 'wasmBinaryFile??=findWasmBinary();var result=await instantiateAsync(wasmBinary,wasmBinaryFile,info);';
  if (!glue.includes('export default ') || !glue.includes(instantiate) || !glue.includes('/* ortools-single-thread-browser */')) {
    throw new Error('Unsupported or unpatched Emscripten runtime: ' + runtime);
  }
  const patched = glue
    .replace('export default ', 'const createModule = ')
    .replace(instantiate, 'var result={instance:new WebAssembly.Instance(compiled,info),module:compiled};');
  const { code } = await transform(`import compiled from '../../wasm/${runtime}.wasm';
import { loadCompiledRuntime } from '../runtime_loader.js';
${patched}
export const ${load} = () => loadCompiledRuntime('${runtime}', createModule);`, {
    format: 'esm', target: 'es2022', minifySyntax: true,
    // Select the existing one-thread path even under nodejs_compat, where
    // process is exposed but Node's filesystem and pthread loader don't apply.
    define: { 'globalThis.crossOriginIsolated': 'false', 'globalThis.process': 'undefined', 'import.meta.url': '""' },
  });
  await writeFile(path.join(output, 'runtime', name + '.js'), code);
}
