#!/bin/sh
set -eu
# Keep the signed package indexes fixed, including transitive dependencies.
rm -f /etc/apt/sources.list.d/debian.sources
echo 'deb [check-valid-until=no] https://snapshot.debian.org/archive/debian/20261220T000000Z/ trixie main' > /etc/apt/sources.list
apt-get -o Acquire::Retries=4 update
apt-get install -y --no-install-recommends cmake ninja-build "$@"
rm -rf /var/lib/apt/lists/*
