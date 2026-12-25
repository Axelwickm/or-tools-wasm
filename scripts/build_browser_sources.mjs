import { cp, mkdir, readdir, rm, writeFile, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const require = createRequire(new URL('../javascript/package.json', import.meta.url));
const { build, transform } = require('esbuild');
const sourceDir = path.join(rootDir, 'javascript/lib');
const packageBuildDir = path.join(rootDir, 'javascript/build/javascript');
const outDir = path.join(packageBuildDir, 'browser');
const publicEntryNames = [
  'index',
  'cp-sat',
  'routing',
  'mathopt',
  'mp-solver',
  'pdlp',
  'knapsack',
  'network-flow',
  'set-cover',
  'rcpsp',
];
const solverBuilds = [
  { directory: 'cp_sat', publicEntries: ['cp-sat', 'rcpsp'] },
  { directory: 'knapsack', publicEntries: ['knapsack'] },
  { directory: 'mathopt', publicEntries: ['mathopt'] },
  { directory: 'mp_solver', publicEntries: ['mp-solver'] },
  { directory: 'network_flow', publicEntries: ['network-flow'] },
  { directory: 'pdlp', publicEntries: ['pdlp'] },
  { directory: 'routing', publicEntries: ['routing'] },
  { directory: 'set_cover', publicEntries: ['set-cover'] },
];

async function* listDeclarationFiles(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      yield* listDeclarationFiles(entryPath);
    } else if (entry.isFile() && entry.name.endsWith('.d.ts')) {
      yield entryPath;
    }
  }
}

async function transpileSource(sourcePath) {
  const relativePath = path.relative(sourceDir, sourcePath);
  const outputPath = path.join(outDir, relativePath.replace(/\.ts$/, '.js'));
  const source = await readFile(sourcePath, 'utf8');
  const result = await transform(source, {
    loader: 'ts',
    format: 'esm',
    target: 'es2020',
    minifySyntax: true,
    sourcemap: false,
  });

  await mkdir(path.dirname(outputPath), { recursive: true });
  const wasmPrefix = path.relative(path.dirname(outputPath), path.join(packageBuildDir, 'wasm')).split(path.sep).join('/');
  const code = result.code.replaceAll('#internal-wasm/', `${wasmPrefix}/`).replaceAll('?no-inline', '');

  await writeFile(outputPath, code);
}

const externalRuntimeLoaderPlugin = {
  name: 'external-runtime-loader',
  setup(buildContext) {
    buildContext.onResolve({ filter: /^node:/ }, (args) => ({
      path: args.path,
      external: true,
    }));
    buildContext.onResolve({ filter: /^(?:\.\.?\/)+(?:runtime_loader|runtime\/[^/]+)\.js$/ }, (args) => ({
      path: `./${args.path.match(/(?:runtime_loader|runtime\/[^/]+)\.js$/)[0]}`,
      external: true,
    }));
  },
};

const workerBundlePlugin = {
  name: 'worker-bundle',
  setup(buildContext) {
    buildContext.onResolve({ filter: /^node:/ }, (args) => ({
      path: args.path,
      external: true,
    }));
  },
};

async function bundleBrowserEntry() {
  for (const entryName of publicEntryNames) {
    await build({
      entryPoints: [path.join(sourceDir, `${entryName}.ts`)],
      outfile: path.join(outDir, `${entryName}.js`),
      bundle: true,
      format: 'esm',
      platform: 'browser',
      target: 'es2020',
      minifySyntax: true,
      sourcemap: false,
      plugins: [externalRuntimeLoaderPlugin],
    });
  }
}

async function bundleSolverWorkers() {
  for (const { directory } of solverBuilds) {
    const outfile = path.join(outDir, directory, 'worker.js');
    await build({
      entryPoints: [path.join(sourceDir, directory, 'worker.ts')],
      outfile,
      bundle: true,
      format: 'esm',
      platform: 'browser',
      target: 'es2020',
      minifySyntax: true,
      sourcemap: false,
      plugins: [workerBundlePlugin],
    });

    const source = await readFile(outfile, 'utf8');
    await writeFile(
      outfile,
      source
        .replaceAll('#internal-wasm/', '../../wasm/')
        .replaceAll('?no-inline', ''),
    );
  }
}

async function patchBundledSolverWorkerUrls() {
  for (const { directory, publicEntries } of solverBuilds) {
    for (const entryName of publicEntries) {
      const entryPath = path.join(outDir, `${entryName}.js`);
      const source = await readFile(entryPath, 'utf8');
      const patchedSource = source
        .replaceAll(
          'new URL("./worker.js", import.meta.url)',
          `new URL("./${directory}/worker.js", import.meta.url)`,
        )
        .replaceAll('#internal-wasm/', '../wasm/')
        .replaceAll('?no-inline', '');
      if (patchedSource !== source) {
        await writeFile(entryPath, patchedSource);
      }
    }
  }
}

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

// Public entries and workers are bundled. Only the shared runtime loader and
// per-runtime asset modules remain external so consumers can omit unused WASM.
for (const sourceName of ['browser_threading.ts', 'runtime_loader.ts', 'runtime_loader_core.ts',
  ...(await readdir(path.join(sourceDir, 'runtime'))).filter(name => name.endsWith('.ts'))
    .map(name => `runtime/${name}`)]) {
  await transpileSource(path.join(sourceDir, sourceName));
}

await bundleBrowserEntry();
await bundleSolverWorkers();
await patchBundledSolverWorkerUrls();

// The runtime is bundled. Ship its matching type declarations locally too so
// TypeScript consumers don't have to install a second copy of the runtime.
const declarationsDir = path.join(packageBuildDir, 'lib');
const protobufTypes = path.join(declarationsDir, 'vendor/protobuf');
const protobufRoot = path.resolve(require.resolve('@bufbuild/protobuf'), '../../esm');
await cp(protobufRoot, protobufTypes, {
  recursive: true,
  filter: source => !path.extname(source) || source.endsWith('.d.ts'),
});

try {
  for await (const declarationPath of listDeclarationFiles(path.join(packageBuildDir, 'lib'))) {
    const declaration = await readFile(declarationPath, 'utf8');
    let prefix = path.relative(path.dirname(declarationPath), protobufTypes).split(path.sep).join('/');
    if (!prefix.startsWith('.')) prefix = './' + prefix;
    const patchedDeclaration = declaration
      .replace(/(['"])@bufbuild\/protobuf(\/codegenv2)?\1/g,
        (_, quote, subpath) => quote + prefix + (subpath ?? '') + '/index.js' + quote)
      .replaceAll('../../build/javascript/wasm/', '../wasm/');
    if (patchedDeclaration !== declaration) {
      await writeFile(declarationPath, patchedDeclaration);
    }
  }
} catch (error) {
  if (error.code !== 'ENOENT') {
    throw error;
  }
}
