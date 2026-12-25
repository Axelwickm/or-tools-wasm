# OR-Tools Routing for JavaScript

Run Google OR-Tools Routing in the browser with multithreaded WebAssembly,
in Node.js, or on a native server through the same API. **No backend required.**

Plan delivery routes and optimize vehicle fleets
with this standalone package’s simple, comprehensive JavaScript and TypeScript API.

Works in the browser without special headers; enable
[COOP/COEP headers](https://github.com/Axelwickm/or-tools-wasm/blob/stable/docs/setup.md#browser-requirements) for multithreaded solving.

- **Broad compatibility:** Run in Chromium-based browsers, Firefox, Node.js,
  Deno, and Bun. We also test WebKit through Playwright and Cloudflare Workers
  locally with `workerd`. Browsers without JSPI support fall back to Asyncify.

[![npm: routing-wasm](https://img.shields.io/npm/v/routing-wasm?logo=npm&label=routing-wasm)](https://www.npmjs.com/package/routing-wasm)
[![npm: cp-sat-wasm](https://img.shields.io/npm/v/cp-sat-wasm?logo=npm&label=cp-sat-wasm)](https://www.npmjs.com/package/cp-sat-wasm)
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
npm install routing-wasm
```

```ts
import { RoutingIndexManager, RoutingModel } from 'routing-wasm';

const distances = [[0, 2, 3], [2, 0, 1], [3, 1, 0]];
const manager = new RoutingIndexManager(3, 1, 0);
const routing = new RoutingModel(manager);
const transit = routing.registerTransitCallback((from, to) =>
  distances[manager.indexToNode(from)][manager.indexToNode(to)]);
routing.setArcCostEvaluatorOfAllVehicles(transit);
const result = await routing.solve({ executor: 'worker' });
console.log(result);
```

The package includes TypeScript declarations and Routing's native solver
dependencies. No separate CP-SAT package is required.

## Features

- **Route optimization and fleet planning:** build last-mile delivery planners,
  courier dispatch tools, and field-service schedules. Solve traveling salesman
  (TSP) and vehicle routing (VRP) problems.
- **Capacity and delivery windows:** solve capacitated vehicle routing (CVRP) and
  vehicle routing with time windows (VRPTW). Optimize travel distance or cost while
  respecting vehicle capacities, pickups and deliveries, and driver breaks.
- **TypeScript and JavaScript:** define travel costs with callbacks, inspect routes
  and schedules, and reuse assignments to reoptimize routes.
- **Browser and server:** run multithreaded WebAssembly locally in browsers, Node.js,
  Deno, or Bun without sending your model data to a server. Use a native server when
  you want remote execution through the same API.

Native Google OR-Tools Routing, directly in JavaScript. No Python service required.
The same API as `or-tools-wasm/routing`, in a smaller standalone package.

## Examples

**Click the image to try delivery routing.**

<p>
  <a href="https://axelwickman.com/or-tools-wasm/routing_dispatch.html"><img src="../../media/vrp.gif" alt="OR-Tools vehicle routing and delivery dispatch on a map" width="100%"></a>
</p>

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

The existing `or-tools-wasm/routing` import remains supported. Choose either distribution; installing both duplicates runtime assets. Model objects should be used with the API that created them.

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

- [Routing API reference](api.md) — model building, solving, results and proto access.
- [Browser setup](https://github.com/Axelwickm/or-tools-wasm/blob/main/docs/setup.md#browser-requirements) and [server configuration](https://github.com/Axelwickm/or-tools-wasm/blob/main/server/README.md).
- [Simple Routing](https://axelwickman.com/or-tools-wasm/routing_simple.html), [Vehicle Routing Problem](https://axelwickman.com/or-tools-wasm/routing_vrp.html) and [Dispatch Map](https://axelwickman.com/or-tools-wasm/routing_dispatch.html).
