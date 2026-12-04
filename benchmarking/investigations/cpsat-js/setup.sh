#!/usr/bin/env bash
# Network required. Installs only into /tmp; leaves production code untouched.
set -euo pipefail
INVESTIGATION_DIR=$(cd -- "$(dirname -- "$0")" && pwd)
COMPETITOR_DIR=${CPSAT_COMPETITOR:-/tmp/cpsat-js-investigation}
EXPECTED_SHA=93558935fd7367863b16adfea7650cec4d9c2969
if [[ ! -d "$COMPETITOR_DIR/.git" ]]; then
  git clone https://github.com/owen-lacey/cpsat-js.git "$COMPETITOR_DIR"
  git -C "$COMPETITOR_DIR" checkout --detach "$EXPECTED_SHA"
fi
[[ $(git -C "$COMPETITOR_DIR" rev-parse HEAD) == "$EXPECTED_SHA" ]] || { echo 'Competitor SHA mismatch'; exit 1; }
(
  cd "$COMPETITOR_DIR"
  npm ci --cache /tmp/cpsat-npm-cache
  npm pack cpsat-js@1.5.1 --pack-destination /tmp --cache /tmp/cpsat-npm-cache
  tar -xzf /tmp/cpsat-js-1.5.1.tgz --strip-components=1 -C "$COMPETITOR_DIR" package/build package/dist
  mkdir -p /tmp/cpsat-js-published
  tar -xzf /tmp/cpsat-js-1.5.1.tgz --strip-components=1 -C /tmp/cpsat-js-published
  if [[ ! -e /tmp/cpsat-js-published/node_modules ]]; then
    ln -s "$COMPETITOR_DIR/node_modules" /tmp/cpsat-js-published/node_modules
  fi
  npm run build:proto
  npm run build:ts
  npm test -- --maxWorkers=1 --no-file-parallelism
)
for specification in '912 9.12.4544' '915 9.15.6755'; do
  read -r suffix version <<< "$specification"
  python3 -m venv "/tmp/cpsat-native-$suffix"
  "/tmp/cpsat-native-$suffix/bin/pip" install -r "$INVESTIGATION_DIR/evidence/native-$suffix-requirements.txt"
done
/tmp/cpsat-native-912/bin/python "$INVESTIGATION_DIR/generate_models.py"
echo 'Ready. Existing local project WASM artifacts are required; see README.md for their hashes and rebuild instructions.'
