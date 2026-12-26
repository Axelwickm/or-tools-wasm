#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT

protoc -I. --cpp_out="$out" \
  ortools/sat/{cp_model,sat_parameters}.proto \
  ortools/linear_solver/linear_solver.proto ortools/util/optional_boolean.proto \
  ortools/constraint_solver/{routing_enums,routing_heuristic_parameters,routing_ils,routing_parameters,solver_parameters}.proto \
  ortools/glop/parameters.proto ortools/pdlp/{solve_log,solvers}.proto \
  ortools/math_opt/{*,solvers/*,solvers/gscip/gscip}.proto
mapfile -d "" sources < <(find "$out/ortools" -name "*.pb.cc" -print0)
"${CXX:-c++}" -std=c++17 -I"$out" javascript/tests/protobuf/oracle.cc \
  "${sources[@]}" -lprotobuf -pthread -o "$out/oracle"

javascript/node_modules/.bin/esbuild javascript/tests/protobuf/differential.test.ts \
  --platform=node --format=esm --bundle --outfile="$out/differential.mjs"
node --test "$out/differential.mjs"
