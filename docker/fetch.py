"""Download the selected archives for offline CMake and SDK builds."""
import argparse
import hashlib
import json
import os
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("groups", nargs="+", choices=["host", "wasm", "server", "optional"])
groups = set(parser.parse_args().groups)
directory = Path(os.environ["ORTOOLS_ARCHIVES"])
directory.mkdir(parents=True, exist_ok=True)
lock = json.loads(Path("cmake/sources.json").read_text())


def fetch(name):
    entry = lock[name]
    sdk = name == "emscripten"
    required = ["wasm"] if sdk else entry["groups"] or ["optional"]
    if not groups.intersection(required):
        return
    path = directory / (name + (".tar.xz" if sdk else ".tar.gz"))
    url = entry["url"].replace("@rev@", entry["rev"])
    subprocess.run(["curl", "-fsSL", "--retry", "4", "-o", path, url], check=True)
    with path.open("rb") as archive:
        if hashlib.file_digest(archive, "sha256").hexdigest() != entry["sha256"]:
            raise ValueError(f"Checksum mismatch for {name}")
    print(f"Verified {name}", flush=True)


with ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(fetch, lock))
