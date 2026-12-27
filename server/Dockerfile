FROM node:26.15.1-trixie@sha256:92161bd46fb90ae229ff170d73c37f231bb152f52d2264b72b8ac5d00c760f21 AS builder
WORKDIR /repo
COPY docker/install-tools.sh docker/
RUN sh docker/install-tools.sh libssl-dev
ENV ORTOOLS_ARCHIVES=/archives SOURCE_DATE_EPOCH=315532800
COPY docker/fetch.py docker/
COPY cmake/sources.json cmake/
RUN python3 docker/fetch.py server

COPY CMakeLists.txt Version.txt ./
COPY bridge-types bridge-types
COPY cmake cmake
COPY javascript/*.h javascript/*.in javascript/
COPY ortools ortools
COPY patches patches
COPY scripts/embed_proto.cmake scripts/
COPY server server

ARG NATIVE_BUILD_CACHE_ID=ortools-native-cmake-build
ARG NATIVE_BUILD_JOBS=4
RUN --network=none --mount=type=cache,id=${NATIVE_BUILD_CACHE_ID},target=/build/server,sharing=locked \
  set -eu; \
  # Cached objects may be newer than the checkout.
  find . -type f -exec touch {} +; \
  cmake -S server -B /build/server -G Ninja \
    -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_LIBDIR=lib \
    -DBUILD_DEPS=ON -DBUILD_SHARED_LIBS=ON -DBUILD_TESTING=OFF \
    -DCMAKE_JOB_POOLS=link=1 -DCMAKE_JOB_POOL_LINK=link; \
  cmake --build /build/server --parallel "$NATIVE_BUILD_JOBS" --target ortools_server server_tests; \
  cd /build/server; \
  mkdir -p /output/lib; \
  cp ortools_server server_*_test run_server_tests.sh /output/; \
  cp -a lib/*.so* /output/lib/; \
  cp -L /usr/lib/*-linux-gnu/libssl.so.3 /usr/lib/*-linux-gnu/libcrypto.so.3 /output/lib/

FROM debian:trixie-slim@sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979
COPY --from=builder /output/ /build/server/
ENV LD_LIBRARY_PATH=/build/server/lib
USER 10001:10001
CMD ["/build/server/ortools_server"]
