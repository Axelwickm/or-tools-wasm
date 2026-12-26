# Testing

Run commands below from the repository root. The fixture suites test the packed
public package; site tests check the examples users interact with.

## Native protobuf compatibility

Run `npm --prefix javascript run test:protobuf` after installing the JavaScript
development dependencies. On Ubuntu, install `g++`, `protobuf-compiler` and
`libprotobuf-dev`. The test compiles C++ message classes from the checked-out
OR-Tools schemas in a temporary directory. It does not require a WASM build.

Each case pairs a native text-format fixture with JavaScript input. The C++
reader normalizes both wire encodings before comparison so map ordering and
packed versus unpacked fields do not cause false failures. The tests also
decode native bytes in JavaScript and round-trip them through C++. Some cases
intentionally use values outside valid solver domains to exercise the wire
format. The Node package fixture checks public byte types and optional values
against the behavior of version 2.2.1.

## Fixture matrix

Run the full fixture matrix:

```sh
npm --prefix javascript run test:fixtures
```

This runs shared solver cases through Vite, Webpack, Rollup, Deno, Node, Bun,
and local Cloudflare Workers. Browser fixtures cover Chromium, Firefox, and Playwright WebKit, dev and
static serving where supported, direct execution, the worker bridge, and solver
thread settings.

WebKit coverage uses Playwright’s patched browser build. It does not establish
compatibility with released Safari or iOS Safari; those need separate device tests.
The Vite fixture and site servers send `Cache-Control: no-store`: WebKit 27.2
can reject cached worker reloads after startup cancellation with a COEP error.
Both JSPI and Asyncify are tested when JSPI is available.

For focused iteration:

```sh
npm --prefix javascript run test:fixtures:browser
npm --prefix javascript run test:fixtures:runtime
npm --prefix javascript run test:fixture:node
```

Shared cases use `executorFixtureModes`: direct and worker by default, plus
server when `ORTOOLS_TEST_SERVER=1`. The package workflow runs all three modes
in Node, Bun, Deno, and Vite static Chromium against the native server. Other
browser/bundler jobs run direct and worker modes. Runtime lifecycle and
worker-pool tests stay local because they test local runtime behavior.

Case-ID/mode checks reject missing combinations. Shared cases resolve public
package types from the same packed artifact as each fixture; the fixture
installer installs it into both the fixture and `tests`.

Run the full matrix before landing solver API, worker bridge, threading, or
packaging changes. See [shared test cases](../../tests/cases/README.md) for case
organization and the [parity audit](audits/solver-python-test-parity-audit.md)
for upstream Python coverage.

## Cloudflare Workers

With the WASM artifacts built, run the following from the repository root.

```sh
npm --prefix javascript run test:fixture:cloudflare
```

The fixture packs all three distributions, type-checks the consumers, and runs
two requests per entry script in Wrangler's local `workerd`. Both standalone
packages and all nine full-package solver imports run with and without
`nodejs_compat`. CI uses the packed artifacts from the package job.
No account, deployment, or remote bindings are needed.

For the v2.2.2 deployment check, a temporary Worker exposed the two fixture
handlers behind token authentication. Five alternating requests to each handler
returned HTTP 200 and `OK` with the default runtime cache. Clearing the cache
after each full-suite request had triggered Cloudflare error 1102 on the
second full run. The Worker was deleted after testing.

## Example site

Building the local site requires Node and npm, Git, Python 3, CMake 3.20 or
newer, and native C/C++ build tools with Make or Ninja. The build script installs
the pinned Emscripten SDK automatically. A first build downloads the toolchain
and dependencies and compiles the WASM runtimes.

Start the local site:

```sh
npm --prefix javascript install
npm --prefix javascript run dev
```

`dev` builds the library before starting Vite. To build the library without
starting the site, use `npm --prefix javascript run build:lib`.

On any example page, select an executor to choose local or server execution.
See [native server setup](../../server/README.md) for the Docker command and
optional authentication.

After building the library, run the site model and support tests:

```sh
npm --prefix javascript run test:site
```

This type-checks the site and tests the Calendar Scheduling model's
dependencies, shared people, lunch, leave, pins, and deadlines. The calendar's
displayed model is the same source that runs the page. The suite also checks
server-request errors and timeouts, plus viewport declarations.

Install Chromium and its system dependencies once, then run the browser checks:

```sh
(cd javascript && npx playwright install --with-deps chromium)
npm --prefix javascript run test:site:browser
```

This builds the site and runs Chromium checks for:

- A real worker solve on every solver example.
- Representative parameter changes: problem sizes, backends, capacity,
  deadline, formulation, and Sudoku generation.
- Mobile layouts on every page.
- Server-unavailable reporting and optional bearer-token forwarding on every
  server-enabled page, including clearing tokens and not persisting them.
- Calendar preferences, locks, dragging, reset, and failure recovery.

A completeness check requires new example pages to register a successful-solve
test. CI runs both site suites. These browser smoke checks complement the
shared solver fixtures; existing examples have not yet all been migrated to
isolated model tests.

## Native server

Native tests cover the scheduler, solver executors, job service, HTTP transport,
and configuration:

```sh
docker compose -f server/docker-compose.yml run --build --rm ortools-native-test
```

See [server setup](../../server/README.md) for deployment and protocol details.

## Browser isolation fallback

Run `npm --prefix javascript run test:browser:isolation` with existing WASM assets.
This tests all seven runtimes with and without headers in Chromium, Firefox and
WebKit, using JSPI and Asyncify where supported. It does not rebuild WASM.
