# Release builds target linux/amd64. The SDK is locked in cmake/sources.json.
FROM node:26.15.1-trixie@sha256:92161bd46fb90ae229ff170d73c37f231bb152f52d2264b72b8ac5d00c760f21 AS tools
WORKDIR /build/source
COPY docker/install-tools.sh docker/
RUN sh docker/install-tools.sh
ENV ORTOOLS_ARCHIVES=/archives SOURCE_DATE_EPOCH=315532800

FROM tools AS sources
COPY docker/fetch.py docker/
COPY cmake/sources.json cmake/
RUN python3 docker/fetch.py host wasm

FROM tools AS modules
COPY javascript/package*.json javascript/
RUN npm ci --prefix javascript --ignore-scripts --no-audit --no-fund
ENV npm_config_offline=true
RUN --network=none npm rebuild --prefix javascript

FROM modules AS protobuf-test
RUN sh docker/install-tools.sh protobuf-compiler libprotobuf-dev
COPY ortools ortools
COPY javascript/lib javascript/lib
COPY javascript/tests/protobuf javascript/tests/protobuf
RUN --network=none npm --prefix javascript run test:protobuf

FROM sources AS checks
RUN python3 docker/fetch.py server optional
COPY cmake cmake
COPY scripts scripts
RUN --network=none bash scripts/test_incremental_patch.sh && python3 -B scripts/test_release_artifacts.py

FROM sources AS protoc
COPY cmake/host.CMakeLists.txt cmake/locked.cmake cmake/
COPY patches patches
ARG JOBS=4
RUN --network=none sed "s|@CMAKE_CURRENT_SOURCE_DIR@|$PWD|g" cmake/host.CMakeLists.txt > CMakeLists.txt && \
    cmake -S . -B /host -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_CXX_STANDARD=17 \
      -DCMAKE_CXX_FLAGS_RELEASE="-O1 -DNDEBUG" -DCMAKE_RUNTIME_OUTPUT_DIRECTORY=/host/bin && \
    cmake --build /host --target protoc --parallel "$JOBS" && /host/bin/protoc --version

FROM sources AS sdk
ENV EM_CONFIG=/build/source/.emscripten EMCC_CORES=2 BINARYEN_CORES=1
RUN --network=none mkdir sdk && tar xf /archives/emscripten.tar.xz -C sdk --strip-components=1 && \
    printf "LLVM_ROOT = '%s/sdk/bin'\nBINARYEN_ROOT = '%s/sdk'\nNODE_JS = '%s'\n" \
      "$PWD" "$PWD" "$(command -v node)" > "$EM_CONFIG" && sdk/emscripten/emcc --version

FROM sdk AS wasm
COPY --from=modules /build/source/javascript/node_modules javascript/node_modules
ENV PATH="/build/source/javascript/node_modules/.bin:${PATH}"
COPY --from=protoc /host/bin/protoc /usr/local/bin/protoc
COPY CMakeLists.txt Version.txt ./
COPY cmake cmake
COPY patches patches
COPY ortools ortools
COPY bridge-types bridge-types
COPY javascript/*.cc javascript/*.h javascript/*.in javascript/
COPY scripts/embed_proto.cmake scripts/prune_wasm_outputs.mjs scripts/
ARG JOBS=4
RUN --network=none cmake -S . -B build -G Ninja \
      -DCMAKE_TOOLCHAIN_FILE="$PWD/sdk/emscripten/cmake/Modules/Platform/Emscripten.cmake" \
      -DOR_TOOLS_PROTOC_EXECUTABLE=/usr/local/bin/protoc -DBUILD_SHARED_LIBS=OFF \
      -DCMAKE_JOB_POOLS=link=3 -DCMAKE_JOB_POOL_LINK=link && \
    cmake --build build --parallel "$JOBS" --target cp_sat_runtime_site && \
    node scripts/prune_wasm_outputs.mjs

FROM modules AS packages
COPY README.md LICENSE ./
COPY docs/solvers/cp-sat/README.md docs/solvers/cp-sat/
COPY docs/solvers/routing/README.md docs/solvers/routing/
COPY javascript javascript
COPY tests tests
COPY ortools ortools
COPY bridge-types bridge-types
COPY scripts scripts
COPY --from=wasm /build/source/build/javascript/ javascript/build/javascript/
ARG RELEASE_EPOCH
ENV GITHUB_REF=refs/heads/stable
RUN --network=none export SOURCE_DATE_EPOCH="${RELEASE_EPOCH:?Pass the release commit timestamp}" && \
    python3 scripts/release_artifacts.py normalize javascript/build/javascript/wasm javascript/build/javascript/node-wasm && \
    npm --prefix javascript run patch:wasm-runtime && \
    npm --prefix javascript run pack:js && npm --prefix javascript run pack:solvers && \
    python3 scripts/release_artifacts.py package /result javascript/build/javascript/lib/*.tgz javascript/build/solver-packages/*.tgz && \
    cd /result && sha256sum --check --quiet SHA256SUMS

FROM scratch AS release
COPY --from=packages /result/ /
