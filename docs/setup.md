# Setup

## Choose a package

| Package | Includes | Import |
| --- | --- | --- |
| [`or-tools-wasm`](https://www.npmjs.com/package/or-tools-wasm) | All solvers | `or-tools-wasm/<solver>` |
| [`cp-sat-wasm`](https://www.npmjs.com/package/cp-sat-wasm) | CP-SAT and its runtimes | `cp-sat-wasm` |
| [`routing-wasm`](https://www.npmjs.com/package/routing-wasm) | Routing and its runtimes | `routing-wasm` |

All three packages bundle their JavaScript runtime and TypeScript declarations.
Installing one adds no other npm packages.

The standalone packages expose the same solver APIs as the full library, with a
smaller installation. Choose either distribution for a solver; installing both
duplicates its runtime assets.

```sh
npm install or-tools-wasm
# Or install just the solver you need:
npm install cp-sat-wasm
npm install routing-wasm
```

```ts
import { CpModel, CpSat } from 'cp-sat-wasm';
import { RoutingIndexManager, RoutingModel } from 'routing-wasm';
```

See the [CP-SAT](solvers/cp-sat/README.md) and
[Routing](solvers/routing/README.md) quick starts.

## jsDelivr (no bundler)

Import the standalone packages directly in a browser using versioned URLs:

- [CP-SAT](https://cdn.jsdelivr.net/npm/cp-sat-wasm@2.2.1/build/javascript/browser/cp-sat.js)
- [Routing](https://cdn.jsdelivr.net/npm/routing-wasm@2.2.1/build/javascript/browser/routing.js)

This setup supports single-threaded solves on pages **without COOP/COEP headers**.
Use `executor: 'direct'` and, for CP-SAT, `numWorkers: 1`. Solving runs on the main
thread and may block the UI. Serve the page over HTTP or HTTPS.

```html
<!doctype html>
<title>CP-SAT via jsDelivr</title>
<pre id="result">Solving…</pre>
<script type="module">
  import { CpModel, CpSat } from
    'https://cdn.jsdelivr.net/npm/cp-sat-wasm@2.2.1/build/javascript/browser/cp-sat.js';

  const model = new CpModel();
  const desks = model.newIntVar(0, 4, 'desks');
  const tables = model.newIntVar(0, 3, 'tables');
  model.addLinearConstraint(desks.times(3).plus(tables.times(4)), 0, 12);
  model.maximize(desks.times(20).plus(tables.times(30)));

  const result = await CpSat.solve(model, { executor: 'direct', numWorkers: 1 });
  document.querySelector('#result').textContent = `Profit: ${result.objectiveValue}`;
</script>
```

For Routing, use its URL above and `routing.solve({ executor: 'direct' })`.
The runtime and WASM assets load automatically from the same package version.
Both JSPI and the Asyncify fallback work with this setup.

Use the standalone packages for these CDN imports: the full `or-tools-wasm@2.2.1`
package exceeds jsDelivr's package-size limit.

## First solve

Public APIs use solver-scoped imports. For example, build a CP-SAT model and
solve it:

```ts
import { CpModel, CpSat } from 'or-tools-wasm/cp-sat';

const model = new CpModel();

const desks = model.newIntVar(0, 4, 'desks');
const tables = model.newIntVar(0, 3, 'tables');

model.addLinearConstraint(desks.times(3).plus(tables.times(4)), 0, 12);
model.maximize(desks.times(20).plus(tables.times(30)));

const result = await CpSat.solve(model, { numWorkers: 1 });

console.log(result.status);
if (result.hasSolution) {
  console.log({
    desks: result.value(desks),
    tables: result.value(tables),
    profit: result.objectiveValue,
  });
}
```

Browser calls use a worker by default to keep the main thread responsive.
Choose `executor: 'direct'` or `'worker'` explicitly, or pass
`executor: { type: 'server', url: 'http://localhost:17827' }` for native execution.

Start the native server from the repository root:

```sh
docker compose -f server/docker-compose.yml up --build
```

Solve calls share execution controls: `executor` selects where to run,
`onEvent` reports progress, and `signal` requests cancellation.

## Browser requirements

Browsers work without special headers using one solver thread. Automatic execution
runs directly and may block the UI. For parallel solving, worker callbacks and
native interruption, enable:

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

Without headers, use one solver thread and solver time limits instead of native
interruption in Routing, MPSolver and MathOpt. Explicit workers support solves
without synchronous callback replies. Node.js, Bun and Deno do not need these headers.

To silence the once-per-page warning before solving:

```ts
import { setSingleThreadWarningEnabled } from 'or-tools-wasm';
setSingleThreadWarningEnabled(false);
```

Server-only execution does not load local WASM and does not require these
headers. The server must still be reachable from the page under the browser's
CORS and mixed-content rules.

See [Bundler configuration](#bundler-configuration) for Vite, Webpack, and
Rollup setup.

## Node, Deno, and Bun

Node and Bun work with normal ESM imports and do not need browser
cross-origin-isolation headers.

Deno needs permissions to read package assets and inspect CPU count:

```sh
deno run --allow-read --allow-sys=cpus your-script.ts
```

Server execution also needs `--allow-net` permission for the server endpoint.

Node uses the JSPI runtime when `WebAssembly.promising` is available and falls
back to Asyncify otherwise. Deno and Bun use the package's Asyncify runtime
path.

## Cloudflare Workers

Use the usual imports with Wrangler. Its `workerd` export condition selects a
single-threaded JSPI build with static WASM imports. The default executor runs
directly in the request handler. No binding, Node.js compatibility flag, or
separate solver service is required.

```ts
import { CpModel, CpSat } from 'cp-sat-wasm';

export default {
  async fetch() {
    const model = new CpModel();
    const x = model.newIntVar(0, 10, 'x');
    model.maximize(x);
    const result = await CpSat.solve(model);
    return Response.json({ x: Number(result.value(x)) });
  },
};
```

The same example works with `or-tools-wasm/cp-sat`. Import just the solver you
need. Keep thread counts at one and omit `executor: 'worker'` because
[Workers do not provide Web Workers](https://developers.cloudflare.com/workers/runtime-apis/webassembly/#threading).

We verified all nine solver entry points and both standalone packages on a
deployed Cloudflare Worker. [CI runs the same solver checks](development/testing.md#cloudflare-workers)
in local `workerd`.

Let the Worker reuse cached WASM instances between requests. Calling
`terminateLoadedRuntimeThreads()` after each request clears the cache and can
trigger resource limit errors when the next request reloads multiple solvers.
Check bundle size, memory, and CPU usage against [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).
[Clocks on deployed Workers](https://developers.cloudflare.com/workers/runtime-apis/performance/)
can stay frozen during computation. Prefer solver-specific work limits such as
CP-SAT's `maxDeterministicTime` over wall-clock limits or timer cancellation.

## Bundler configuration

The configurations below let the bundler emit worker scripts and WebAssembly
files from package imports. No manual copying into `public/` or `static/` is
required.

### Vite

For Vite apps, keep `or-tools-wasm` out of dependency optimization so Vite
handles the worker and WebAssembly URLs through its normal asset pipeline.
Use ES module output for workers. To enable multiple WebAssembly threads,
set cross-origin isolation headers on the development and preview servers.

```ts
// vite.config.ts
import { defineConfig } from 'vite';

export default defineConfig({
  optimizeDeps: {
    exclude: ['or-tools-wasm'],
  },
  worker: {
    format: 'es',
  },
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  preview: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
});
```

### Webpack

For Webpack 5, enable async WebAssembly, emit `.wasm` files as resources, and
use `publicPath: 'auto'` so worker and WebAssembly URLs resolve from the emitted
bundle location:

```js
// webpack.config.cjs
const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

module.exports = {
  output: {
    publicPath: 'auto',
  },
  experiments: {
    asyncWebAssembly: true,
  },
  module: {
    rules: [
      {
        test: /\.wasm$/,
        type: 'asset/resource',
      },
    ],
  },
  devServer: {
    headers,
  },
};
```

### Rollup

Rollup core does not bundle module workers or emit `new URL(...,
import.meta.url)` assets by itself. The verified fixture uses Rollup's standard
plugin surface for those features. Static Rollup output must still be served
with the same cross-origin-isolation headers shown above:

```js
// rollup.config.mjs
import { nodeResolve } from '@rollup/plugin-node-resolve';
import OMT from '@surma/rollup-plugin-off-main-thread';
import { importMetaAssets } from '@web/rollup-plugin-import-meta-assets';

function moduleRelativeFileUrls() {
  return {
    name: 'module-relative-file-urls',
    resolveFileUrl({ fileName }) {
      return `new URL(${JSON.stringify(fileName)}, import.meta.url).href`;
    },
  };
}

export default {
  input: 'src/main.js',
  output: {
    dir: 'dist',
    format: 'es',
  },
  plugins: [
    nodeResolve({ browser: true }),
    moduleRelativeFileUrls(),
    OMT(),
    importMetaAssets(),
  ],
};
```

Other modern bundlers may also work if they support module workers and
WebAssembly asset emission, but they are not yet officially verified.
