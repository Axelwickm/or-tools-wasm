#!/usr/bin/env bash
# Build the same three tarballs as the two independent CI runners.
set -euo pipefail
cd "$(dirname "$0")/.."
dest=${1:-release-output}
if [[ -e "$dest" || -L "$dest" ]]; then
  echo "Choose a new output directory to avoid mixing releases: $dest" >&2
  exit 1
fi
epoch=$(git log -1 --format=%ct)
docker build --platform linux/amd64 --target release \
  --build-arg RELEASE_EPOCH="$epoch" --build-arg JOBS="${CMAKE_BUILD_PARALLEL_LEVEL:-4}" \
  --output "type=local,dest=$dest" .
(cd "$dest" && sha256sum --check --quiet SHA256SUMS)
