# Building with Docker

## Reproduce the npm release

Run these commands from a clean Git checkout on x86-64 Linux with Docker
BuildKit. Git supplies the commit timestamp. Docker uses the working tree,
so local changes to the sources or README can change the release.

```sh
bash scripts/build_release.sh
```

The script exports the full package, standalone CP-SAT and Routing tarballs,
their unpacked contents, and `SHA256SUMS` to a new `release-output/` directory.
Specify a different output directory as the first argument. The script checks
every file against the generated manifest. To compare it to a published
manifest, follow the [README](../../README.md#reproducing-a-release).

The build uses four parallel jobs by default. Set
`CMAKE_BUILD_PARALLEL_LEVEL` to change this. The Docker release path needs
neither a host SDK nor an initialized emsdk submodule.

## Build inputs and network isolation

The root Dockerfile pins the Node image by digest. The installer uses a
dated, signed Debian snapshot for host tools. The fetch stage verifies each
source archive and the Linux Emscripten SDK against
[the source lock](../../cmake/sources.json). npm downloads dependencies from
`javascript/package-lock.json` with lifecycle scripts disabled and runs
the rebuild scripts offline.

Docker disables networking for the host protobuf compiler, WASM compilation,
runtime patching and packaging. CMake receives local archives through
`ORTOOLS_ARCHIVES` and verifies them again before applying patches. Tool
installation and input downloads require network access on a cold build.

Compilation uses a fixed epoch of 1980-01-01 UTC. Packaging uses the Git
commit time and release README links for the version in `javascript/package.json`.
The release script normalizes archive order, ownership, permissions and
timestamps. It checks generated files for build paths.

## Verification

```sh
docker build --target checks .
docker build --target protobuf-test .
```

The first target verifies optional archives and runs the incremental patch
and packaging tests. The second compares the JavaScript codecs to native
protobuf. CI builds the packages independently on two clean runners and
compares their complete manifests before publishing. To repeat locally
without reusing compiled layers, run the following after the first build.

```sh
docker build --no-cache --platform linux/amd64 --target release \
  --build-arg RELEASE_EPOCH="$(git log -1 --format=%ct)" \
  --output type=local,dest=release-output-b .
diff -u release-output/SHA256SUMS release-output-b/SHA256SUMS
```

## Native server

The server uses the same source lock and snapshot. Its Dockerfile compiles
offline and copies the server, tests and runtime libraries into the final
image. The npm checksum comparison covers the three packages only.

```sh
docker compose -f server/docker-compose.yml build ortools-native
docker compose -f server/docker-compose.yml run --rm ortools-native-test
```

## Local development

The existing npm commands use a writable local build directory and the
emsdk submodule. They can access host tools and the network.

```sh
npm ci --prefix javascript
npm --prefix javascript run test:unit
npm --prefix javascript run pack:lib
```

### Local dependency overrides

CMake skips archive verification and patching for a local
`FETCHCONTENT_SOURCE_DIR_<NAME>` checkout. The lock explicitly sets
`patchOverride` for SCIP to preserve its existing developer workflow.
Configuring a pristine SCIP override applies the compatibility patch in
place before SCIP looks for SoPlex. Subsequent runs detect the applied
patch. Other local overrides remain untouched.

## Updating dependencies

- Update both Dockerfiles together when changing the Node base image.
  Check the Node version against the Package workflow. Update the signed
  Debian snapshot date in `docker/install-tools.sh` for system packages.
- For CMake inputs, update the revision and SHA-256 in `cmake/sources.json`.
  Verify the upstream revision before computing its hash. The archive URL
  uses `@rev@` where available. Boost needs its bundled release archive.
  The groups select host, WASM and server builds. Optional sources are
  verified by the checks target. Set `patch` to a filename under `patches/`.
- Keep the Emscripten archive aligned with `scripts/ensure-emsdk.sh` using
  the pinned submodule’s `emscripten-releases-tags.json`.
- Update JavaScript dependencies through `javascript/package-lock.json`.

Rebuild affected targets to check patch compatibility. Investigate checksum
mismatches before changing the lock.
