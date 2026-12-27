#!/usr/bin/env bash
set -euo pipefail

cmake_dir=$(cd "${1:-$(dirname "$0")/../cmake}" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
mkdir cmake patches
cp "$cmake_dir/locked.cmake" "$cmake_dir/sources.json" cmake/
cat > CMakeLists.txt <<'EOF'
cmake_minimum_required(VERSION 3.20)
project(patch_test NONE)
include(cmake/locked.cmake)
# Extract the real archive without configuring the C++ library.
ortools_declare(absl SOURCE_SUBDIR unused)
FetchContent_MakeAvailable(absl)
configure_file("${absl_SOURCE_DIR}/marker" marker COPYONLY)
EOF
cat > test.patch <<'EOF'
diff --git a/marker b/marker
new file mode 100644
--- /dev/null
+++ b/marker
@@ -0,0 +1 @@
+first
EOF
# Keep test patch creation outside the project so only the lock helper
# can register patch files as configure dependencies.
cat > fixture.cmake <<'EOF'
file(READ cmake/sources.json lock)
foreach(dep absl scip)
  string(JSON filename GET "${lock}" "${dep}" patch)
  configure_file(test.patch "patches/${filename}" COPYONLY)
endforeach()
EOF
cmake -P fixture.cmake
cmake -G Ninja -S . -B build
grep -qx first build/marker
sed -i s/first/second/ patches/*.patch
ninja -C build build.ninja
grep -qx second build/marker

# Exercise the real SCIP declaration with a minimal local source override.
# Its CMakeLists must see the patch even on the first configuration.
mkdir cmake/dependencies scip
cp "$cmake_dir/dependencies/CMakeLists.txt" cmake/dependencies/
cat > scip/CMakeLists.txt <<'EOF'
file(READ "${CMAKE_CURRENT_SOURCE_DIR}/marker" marker)
if(NOT marker STREQUAL "second\n")
  message(FATAL_ERROR "SCIP override configured without its patch")
endif()
EOF
cat >> CMakeLists.txt <<'EOF'
set(BUILD_SCIP ON)
add_subdirectory(cmake/dependencies)
EOF
cmake -S . -B build -DFETCHCONTENT_SOURCE_DIR_SCIP="$work/scip"
cmake -S . -B build
