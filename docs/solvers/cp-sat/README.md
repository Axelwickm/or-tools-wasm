# OR-Tools CP-SAT for JavaScript

Run Google OR-Tools CP-SAT in the browser with multithreaded WebAssembly,
in Node.js, or on a native server through the same API. **No backend required.**

Build schedules and solve constraint optimization problems
with this standalone package’s simple, comprehensive JavaScript and TypeScript API.

- **Parallel solving:** Run with one thread in the browser without special headers.
  Enable [COOP/COEP headers](https://github.com/Axelwickm/or-tools-wasm/blob/stable/docs/setup.md#browser-requirements)
  to use multiple solver threads. CP-SAT solved our
  [employee-scheduling benchmark](#performance) **49.5× faster** with 8 workers versus 1.
- **Small download:** The CP-SAT JSPI WASM binary is **1.85 MB** with Brotli compression.
- **Broad compatibility:** Run in Chromium-based browsers, Firefox, Node.js,
  Deno, and Bun. We also test WebKit through Playwright and Cloudflare Workers
  locally with `workerd`. Browsers without JSPI support fall back to Asyncify.

[![npm: cp-sat-wasm](https://img.shields.io/npm/v/cp-sat-wasm?logo=npm&label=cp-sat-wasm)](https://www.npmjs.com/package/cp-sat-wasm)
[![npm: routing-wasm](https://img.shields.io/npm/v/routing-wasm?logo=npm&label=routing-wasm)](https://www.npmjs.com/package/routing-wasm)
[![npm: or-tools-wasm](https://img.shields.io/npm/v/or-tools-wasm?logo=npm&label=or-tools-wasm)](https://www.npmjs.com/package/or-tools-wasm)
[![GitHub](https://img.shields.io/badge/GitHub-or--tools--wasm-181717?logo=github)](https://github.com/Axelwickm/or-tools-wasm)

[![Package](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml/badge.svg)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Native Server](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/server.yml/badge.svg)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/server.yml)
[![Vite 8 dev Chromium](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Vite%208%20dev%20Chromium&nameFilter=Vite%208%20%2F%20dev%20%2F%20chromium)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Vite 8 dev Firefox](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Vite%208%20dev%20Firefox&nameFilter=Vite%208%20%2F%20dev%20%2F%20firefox)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Vite 8 dev WebKit](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Vite%208%20dev%20WebKit&nameFilter=Vite%208%20%2F%20dev%20%2F%20webkit)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Vite 8 static Chromium](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Vite%208%20static%20Chromium&nameFilter=Vite%208%20%2F%20static%20%2F%20chromium)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Vite 8 static Firefox](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Vite%208%20static%20Firefox&nameFilter=Vite%208%20%2F%20static%20%2F%20firefox)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Vite 8 static WebKit](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Vite%208%20static%20WebKit&nameFilter=Vite%208%20%2F%20static%20%2F%20webkit)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Webpack 5 dev Chromium](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Webpack%205%20dev%20Chromium&nameFilter=Webpack%205%20%2F%20dev%20%2F%20chromium)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Webpack 5 dev Firefox](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Webpack%205%20dev%20Firefox&nameFilter=Webpack%205%20%2F%20dev%20%2F%20firefox)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Webpack 5 dev WebKit](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Webpack%205%20dev%20WebKit&nameFilter=Webpack%205%20%2F%20dev%20%2F%20webkit)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Webpack 5 static Chromium](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Webpack%205%20static%20Chromium&nameFilter=Webpack%205%20%2F%20static%20%2F%20chromium)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Webpack 5 static Firefox](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Webpack%205%20static%20Firefox&nameFilter=Webpack%205%20%2F%20static%20%2F%20firefox)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Webpack 5 static WebKit](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Webpack%205%20static%20WebKit&nameFilter=Webpack%205%20%2F%20static%20%2F%20webkit)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Rollup 4 static Chromium](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Rollup%204%20static%20Chromium&nameFilter=Rollup%204%20%2F%20static%20%2F%20chromium)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Rollup 4 static Firefox](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Rollup%204%20static%20Firefox&nameFilter=Rollup%204%20%2F%20static%20%2F%20firefox)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Rollup 4 static WebKit](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Rollup%204%20static%20WebKit&nameFilter=Rollup%204%20%2F%20static%20%2F%20webkit)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Node 24](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Node%2024&nameFilter=Node%2024%20%2F%20solve)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Node 26.15.1](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Node%2026.15.1&nameFilter=Node%2026.15.1%20%2F%20solve)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Deno 2.9.10](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Deno%202.9.10&nameFilter=Deno%202.9.10%20%2F%20solve)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Bun 1.5.0](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Bun%201.5.0&nameFilter=Bun%201.5.0%20%2F%20solve)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)
[![Cloudflare Workers local](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Cloudflare%20Workers%20local&nameFilter=Cloudflare%20Workers%20%2F%20local)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)

[**Main repository**](https://github.com/Axelwickm/or-tools-wasm) · [Documentation](https://github.com/Axelwickm/or-tools-wasm/blob/main/docs/README.md) · [Full library on npm](https://www.npmjs.com/package/or-tools-wasm) · [Google OR-Tools](https://github.com/google/or-tools)

## Quick start

```sh
npm install cp-sat-wasm
```

```ts
import { CpModel, CpSat } from 'cp-sat-wasm';

const model = new CpModel();
const x = model.newIntVar(0, 10, 'x');
model.maximize(x);
const result = await CpSat.solve(model, { executor: 'worker' });
console.log(result.value(x));
```

The package includes TypeScript declarations and the required runtime. No other
solver package is required.

## Features

- **Scheduling and workforce planning:** build employee rosters, shift schedules,
  school timetables, and job-shop schedules with task dependencies and resource limits.
- **Constraint optimization:** solve assignment, bin packing, resource allocation,
  and Sudoku problems. Find feasible plans or optimize costs, staffing, and production.
- **TypeScript and JavaScript:** model problems with typed variables and constraints,
  read independent solution results, and follow progress with callbacks.
- **Browser and server:** run multithreaded WebAssembly locally in browsers, Node.js,
  Deno, or Bun without sending your model data to a server. Use a native server when
  you want remote execution through the same API.

Native Google OR-Tools CP-SAT, directly in JavaScript. No Python service required.
The same API as `or-tools-wasm/cp-sat`, in a smaller standalone package.

## Examples

**Click an image to try it.**

<p>
  <a href="https://axelwickman.com/or-tools-wasm/project_calendar.html"><img src="../../media/calendar_scheduling.gif" alt="CP-SAT calendar scheduling with task dependencies and employee availability" width="49%"></a>
  <a href="https://axelwickman.com/or-tools-wasm/warehouse_storage.html"><img src="../../media/warehouse_storage.gif" alt="CP-SAT warehouse logistics with pallet placement and shelf weight limits" width="49%"></a>
</p>
<p>
  <a href="https://axelwickman.com/or-tools-wasm/sudoku_generator.html"><img src="../../media/sudoku.gif" alt="CP-SAT Sudoku generation and solving" height="180"></a>
  <a href="https://axelwickman.com/or-tools-wasm/steel_mill_slab.html"><img src="../../media/steel_mill_slab.png" alt="CP-SAT steel mill slab packing" height="180"></a>
</p>

## Performance

`cp-sat-wasm` runs Google's native CP-SAT solver in WebAssembly, with
multithreaded portfolio search and optimized memory allocation.

On an employee-scheduling benchmark, **8 workers solved the problem
49.5× faster** than a single worker.

| Benchmark | 1 worker | 8 workers | Speedup |
| --- | ---: | ---: | ---: |
| Employee scheduling (672 Boolean variables) | 3,413 ms | 69 ms | **49.5×** |
| Binary MIP (95 variables) | 828 ms | 448 ms | **1.85×** |

These December 4, 2026 benchmark results are median warm solver times over
five measured runs after a warm-up, on an Intel i9-14900HX using Node.js 26.13.1,
OR-Tools 9.15 and the JSPI runtime. All runs reached proven optimal solutions.
Times exclude runtime initialization, model construction and API overhead. Speedups depend on
the problem and solver configuration: additional workers activate different
search strategies as well as running in parallel. See the
[reproducible benchmark results](https://github.com/Axelwickm/or-tools-wasm/blob/stable/benchmarking/report/cp-sat-2026-12-04/README.md).

The JSPI CP-SAT WASM binary is **7.25 MB uncompressed, 2.66 MB gzip, or
1.85 MB Brotli** (decimal MB).

## Execution

For [Cloudflare Workers](https://github.com/Axelwickm/or-tools-wasm/blob/main/docs/setup.md#cloudflare-workers),
keep the same imports and omit `executor: 'worker'` from the quick start.
Wrangler selects single-threaded JSPI execution automatically. Tests run in local `workerd`.

Use `executor: 'direct'` for in-process execution, or
`executor: { type: 'server', url: 'http://localhost:17827' }` for an OR-Tools solver server. Server solves do not load local WASM.

Worker execution keeps solving off the application's main thread.

In Node.js, `executor: 'direct'` can block the event loop during a solve, even
when awaited. Timers and timer-driven cancellation cannot run while it is blocked.
Use `executor: 'worker'` when your application needs to stay responsive or cancel
a solve from a timer.

In browsers and Node.js, the runtime uses **JSPI** when supported and automatically falls back to
**Asyncify** when JSPI is unavailable. Both runtimes are included in the package.
Only the selected runtime is loaded.

When shutting down a Node application after direct execution, call
`terminateLoadedRuntimeThreads()` to release retained runtime threads.

The existing `or-tools-wasm/cp-sat` import remains supported. Choose either distribution; installing both duplicates runtime assets. Model objects should be used with the API that created them.

## Compatibility

### Supported runtimes

| Supported | Runtime |
| --- | --- |
| ✅ | Chromium-based browsers |
| ✅ | Firefox |
| ✅ | WebKit (tested through Playwright) |
| ✅ | Node.js |
| ✅ | Deno |
| ✅ | Bun |
| ✅ | [Cloudflare Workers](https://github.com/Axelwickm/or-tools-wasm/blob/main/docs/setup.md#cloudflare-workers) (local `workerd`, single-threaded) |
| ✅ | Native C++ OR-Tools solver server |

**Tested bundlers:** Vite, Webpack, and Rollup.

## Reference and examples

- [CP-SAT API reference](api.md) — model building, solving, results and proto access.
- [Browser setup](https://github.com/Axelwickm/or-tools-wasm/blob/main/docs/setup.md#browser-requirements) and [server configuration](https://github.com/Axelwickm/or-tools-wasm/blob/main/server/README.md).
- [Calendar scheduling](https://axelwickman.com/or-tools-wasm/project_calendar.html), [Steel Mill Slab](https://axelwickman.com/or-tools-wasm/steel_mill_slab.html) and [Model Playground](https://axelwickman.com/or-tools-wasm/model_playground.html).
