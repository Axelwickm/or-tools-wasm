# Google OR-Tools for JavaScript

Run Google OR-Tools in the browser with multithreaded WebAssembly,
in Node.js, or on a native server through the same API. **No backend required.**

Build schedules, optimize routes, and solve assignment and packing problems
with a simple, comprehensive JavaScript and TypeScript API.

- **Parallel solving:** All solvers can run with one thread in the browser without
  special headers. Enable [COOP/COEP headers](docs/setup.md#browser-requirements)
  to use multiple solver threads. CP-SAT solved our
  [employee-scheduling benchmark](docs/solvers/cp-sat/README.md#performance)
  **49.5× faster** with 8 workers versus 1.
- **Small download:** The CP-SAT JSPI WASM binary is **1.85 MB** with Brotli compression.
- **Broad compatibility:** Run in Chromium-based browsers, Firefox, Node.js,
  Deno, Bun, and Cloudflare Workers. We also test WebKit through Playwright.
  Browsers without JSPI support fall back to Asyncify.

**[API Documentation](docs/README.md)** · **[Try the examples](https://axelwickman.com/or-tools-wasm)** · Used in [PragmaPlanner](https://pragmaplanner.com/?utm_source=or-tools-wasm&utm_medium=readme&utm_campaign=used_in).

[![GitHub](https://img.shields.io/badge/GitHub-or--tools--wasm-181717?logo=github)](https://github.com/Axelwickm/or-tools-wasm)
[![npm](https://img.shields.io/npm/v/or-tools-wasm?logo=npm&label=npm)](https://www.npmjs.com/package/or-tools-wasm)

**Standalone packages:** [![npm: cp-sat-wasm](https://img.shields.io/npm/v/cp-sat-wasm?logo=npm&label=cp-sat-wasm)](https://www.npmjs.com/package/cp-sat-wasm)
[![npm: routing-wasm](https://img.shields.io/npm/v/routing-wasm?logo=npm&label=routing-wasm)](https://www.npmjs.com/package/routing-wasm)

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
[![Cloudflare Workers](https://img.shields.io/github/check-runs/Axelwickm/or-tools-wasm/stable?label=Cloudflare%20Workers&nameFilter=Cloudflare%20Workers)](https://github.com/Axelwickm/or-tools-wasm/actions/workflows/package.yml)

## Quickstart

```sh
npm install or-tools-wasm
```

A workshop has 12 hours available. A desk takes 3 hours and earns 20.
A table takes 4 hours and earns 30. What should it make to maximize profit?

```ts
import { CpModel, CpSat } from 'or-tools-wasm/cp-sat';

const model = new CpModel();
const desks = model.newIntVar(0, 4, 'desks');
const tables = model.newIntVar(0, 3, 'tables');

model.addLinearConstraint(desks.times(3).plus(tables.times(4)), 0, 12);
model.maximize(desks.times(20).plus(tables.times(30)));

const result = await CpSat.solve(model, { numWorkers: 1 });

if (result.hasSolution) {
  console.log({
    desks: result.value(desks),
    tables: result.value(tables),
    profit: result.objectiveValue,
  });
}
```

The optimal plan is **3 tables, no desks, and a profit of 90**.

## Examples

**Click an image to try it.**

<p>
  <a href="https://axelwickman.com/or-tools-wasm/project_calendar.html"><img src="docs/media/calendar_scheduling.gif" alt="CP-SAT calendar scheduling with task dependencies and employee availability" width="49%"></a>
  <a href="https://axelwickman.com/or-tools-wasm/warehouse_storage.html"><img src="docs/media/warehouse_storage.gif" alt="CP-SAT warehouse logistics optimization with pallet placement and shelf weight limits" width="49%"></a>
</p>
<p>
  <a href="https://axelwickman.com/or-tools-wasm/mathopt_factory_floor.html"><img src="docs/media/factory_floor.gif" alt="Factory floor optimization" height="180"></a>
  <a href="https://axelwickman.com/or-tools-wasm/sudoku_generator.html"><img src="docs/media/sudoku.gif" alt="Sudoku solver" height="180"></a>
</p>
<p>
  <a href="https://axelwickman.com/or-tools-wasm/mpsolver_network_design.html"><img src="docs/media/network_design.gif" alt="Network design optimization" height="160"></a>
  <a href="https://axelwickman.com/or-tools-wasm/routing_dispatch.html"><img src="docs/media/vrp.gif" alt="Vehicle routing optimization" height="160"></a>
  <a href="https://axelwickman.com/or-tools-wasm/steel_mill_slab.html"><img src="docs/media/steel_mill_slab.png" alt="Steel mill slab optimization" height="160"></a>
</p>

## Features

- **Scheduling and routing:** build employee rosters, shift schedules, school
  timetables, production plans, and delivery route planners. Solve traveling
  salesman (TSP) and vehicle routing (VRP) problems.
- **Optimization solvers:** Google OR-Tools for constraint programming, linear
  programming (LP), mixed-integer programming (MIP), assignment, bin packing,
  resource allocation, knapsack, and network flow.
- **TypeScript and JavaScript:** use a simple, comprehensive API to build models
  with typed variables and constraints, solve them, and read results.
- **Browser and server:** keep your code simple and portable while tapping into
  the power of multithreaded WebAssembly. Run the same model in the browser,
  Node.js, Deno, or Bun, or send it to a native server.

## Install

```sh
npm install or-tools-wasm
```

Only need one solver? Install [CP-SAT](docs/solvers/cp-sat/README.md) or
[Routing](docs/solvers/routing/README.md) as a smaller standalone package.

```sh
npm install cp-sat-wasm
# Or:
npm install routing-wasm
```

**No bundler:** Load [CP-SAT](https://cdn.jsdelivr.net/npm/cp-sat-wasm@2.2.1/build/javascript/browser/cp-sat.js)
or [Routing](https://cdn.jsdelivr.net/npm/routing-wasm@2.2.1/build/javascript/browser/routing.js)
from jsDelivr for [single-threaded browser use](docs/setup.md#jsdelivr-no-bundler).

For browser headers and bundler configuration, see
[Setup](docs/setup.md).

## Supported solvers

See the [API documentation](docs/README.md) or select a solver below for its reference.

| Supported | Solver | What it does |
| --- | --- | --- |
| ✅ | [CP-SAT](docs/solvers/cp-sat/api.md) | Constraint and integer optimization for Boolean, integer, scheduling, and logical models. |
| ✅ | [Routing](docs/solvers/routing/api.md) | Vehicle routing (VRP), TSP, pickup-delivery, time windows, breaks, resource groups, state-dependent transit, and route reoptimization. |
| ✅ | [MPSolver](docs/solvers/mp-solver/api.md) | Linear and mixed-integer programming with selectable backends, incremental sessions, native MIP callbacks, and solution pools where supported. |
| ✅ | [MathOpt](docs/solvers/mathopt/api.md) | Linear, quadratic, and multi-objective models, incremental solving, and native callbacks. Capabilities depend on the selected backend. |
| ✅ | [GLOP](docs/solvers/mp-solver/api.md) | Google's simplex linear programming solver. |
| ✅ | [PDLP](docs/solvers/pdlp/api.md) | First-order LP and convex diagonal quadratic solving, with native model import and iteration statistics. |
| ✅ | [SAT integer programming](docs/solvers/mp-solver/api.md) | CP-SAT-backed integer programming backend for pure integer linear models. |
| ✅ | [CLP](docs/solvers/mp-solver/api.md) | COIN-OR linear programming backend. |
| ✅ | [GLPK](docs/solvers/mp-solver/api.md) | GNU linear and mixed-integer programming backend. |
| ✅ | [SCIP](docs/solvers/mp-solver/api.md) / [GSCIP](docs/solvers/mathopt/api.md) | SCIP-based mixed-integer optimization through MPSolver and MathOpt. |
| ✅ | [CBC](docs/solvers/mp-solver/api.md) | COIN-OR branch-and-cut mixed-integer programming backend. |
| ✅ | [BOP](docs/solvers/mp-solver/api.md) | Boolean/integer optimization backend through MPSolver. |
| ✅ | [Knapsack](docs/solvers/knapsack/api.md) | Dedicated 0-1 and multi-dimensional knapsack solver, plus the MPSolver Knapsack backend. |
| ✅ | [Network flow](docs/solvers/network-flow/api.md) | Dedicated max-flow, min-cost-flow, and linear-sum assignment algorithms. |
| ✅ | [Assignment](docs/solvers/network-flow/api.md) | Linear-sum assignment through the dedicated Network Flow API. |
| ✅ | [Set Cover](docs/solvers/set-cover/api.md) | Weighted set covering with construction and local-search heuristics, MIP and LP methods, and Lagrangian bounds. |
| ✅ | [RCPSP](docs/solvers/rcpsp/api.md) | Resource-constrained scheduling through CP-SAT, including multimode, RCPSP/Max, consumer-producer, and resource-investment models. |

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
| ✅ | [Cloudflare Workers](docs/setup.md#cloudflare-workers) (single-threaded) |
| ✅ | Native C++ OR-Tools solver server |

Browser and Node.js WebAssembly builds include JSPI and Asyncify runtimes, with automatic selection
for the current environment. Only the selected runtime is loaded.

Browsers default to a worker when cross-origin isolation is enabled. In Node.js,
direct solves can block the event loop. Use `executor: 'worker'` to keep timers
and cancellation responsive. See [execution options](docs/execution.md) for
direct, worker, and server execution, progress events, and cancellation.

WebKit coverage uses Playwright’s browser build, not released Safari or iOS Safari.
WebKit 27.2 can reject cached worker reloads after startup cancellation; our
Vite test and example servers use `Cache-Control: no-store` to avoid this.

**Tested bundlers:** Vite, Webpack, and Rollup.

See [testing](docs/development/testing.md) for the fixture matrix and
[benchmarks](benchmarking/README.md) for performance measurements.

## Reproducing a release

For a release with a published `SHA256SUMS`, use a clean checkout on x86-64
Linux with Docker BuildKit and Git. Replace `vX.Y.Z` with the release tag.

```sh
tag=vX.Y.Z
git checkout "$tag"
bash scripts/build_release.sh
curl -fL "https://github.com/Axelwickm/or-tools-wasm/releases/download/$tag/SHA256SUMS" -o SHA256SUMS
(cd release-output && sha256sum --check) < SHA256SUMS
```

This checks all three npm tarballs and their unpacked files against the
published hashes. See [building with Docker](docs/development/building.md)
for offline compilation, dependency pins, and the native server image.

## About

Built on [Google OR-Tools](https://github.com/google/or-tools).
Maintained by [Axel Wickman](https://axelwickman.com).
Licensed under [Apache 2.0](LICENSE).
