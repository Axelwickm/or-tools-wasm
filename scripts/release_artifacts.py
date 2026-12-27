"""Write reproducible npm archives and a GNU sha256sum manifest."""
import argparse
import gzip
import hashlib
import io
import json
import os
import re
from pathlib import Path, PurePosixPath
import tarfile


def normalize_runtime(path):
    data = path.read_bytes()
    # Precompiled libc++abi uses a virtual SDK prefix. Keep the byte length
    # unchanged so all data addresses and source-map offsets stay valid.
    if path.suffix == ".wasm":
        data = data.replace(b"/emsdk/emscripten/", b"./wasm/emscripten/")
        path.write_bytes(data)
    elif path.suffix == ".map":
        mapping = json.loads(data)
        mapping["sources"] = [
            source.replace("/emsdk/emscripten/", "./wasm/emscripten/", 1)
            for source in mapping["sources"]
        ]
        if any(os.path.isabs(s) for s in mapping["sources"]) or mapping.get("sourceRoot"):
            raise ValueError(f"Absolute or rooted source map in {path}")
        path.write_text(json.dumps(mapping, separators=(",", ":")) + "\n")


def check_paths(name, data):
    if name.endswith((".wasm", ".js", ".mjs", ".cjs", ".map", ".ts")):
        # /home/web_user is a runtime directory in Emscripten's virtual FS.
        if os.fsencode(Path.cwd()) + b"/" in data or re.search(
            rb"/(?:build/source|nix/store|Users|emsdk)/|/home/(?!web_user\b)", data
        ):
            raise ValueError(f"Build path in {name}")


def package(archive, output, epoch):
    with tarfile.open(archive, "r:gz") as source, \
         (output / archive.name).open("wb") as raw, \
         gzip.GzipFile(filename="", mode="wb", fileobj=raw, mtime=epoch) as gz, \
         tarfile.open(fileobj=gz, mode="w", format=tarfile.PAX_FORMAT) as target:
        for entry in sorted(source, key=lambda member: member.name):
            name = PurePosixPath(entry.name)
            if not entry.isfile() or name.parts[:1] != ("package",) or ".." in name.parts:
                raise ValueError(f"Unexpected npm archive member {name}")
            data = source.extractfile(entry).read()
            check_paths(entry.name, data)
            dest = output / archive.stem / name.relative_to("package")
            dest.parent.mkdir(parents=True, exist_ok=True)
            with dest.open("xb") as file:
                file.write(data)
            member = tarfile.TarInfo(entry.name)
            member.size = len(data)
            member.mode = 0o755 if entry.mode & 0o111 else 0o644
            member.mtime = epoch
            target.addfile(member, io.BytesIO(data))


def release(output, archives, epoch):
    output.mkdir()
    for archive in archives:
        package(archive, output, epoch)
    files = sorted(path for path in output.rglob("*") if path.is_file())
    with (output / "SHA256SUMS").open("w") as manifest:
        for path in files:
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            manifest.write(f"{digest}  {path.relative_to(output).as_posix()}\n")


def verify_tarballs(directory, artifact, version):
    full = f"or-tools-wasm-{version}.tgz"
    solvers = {"cp-sat.tgz", "routing.tgz"}
    expected = {
        "npm-package": {full},
        "npm-solver-packages": solvers,
        "github-release": {f"full/{full}"} | {f"solvers/{name}" for name in solvers},
    }[artifact]
    downloaded = {path.relative_to(directory).as_posix() for path in directory.rglob("*.tgz")}
    if downloaded != expected:
        raise ValueError(f"Expected {sorted(expected)}, found {sorted(downloaded)}")

    checksums = {}
    for line in (directory / "SHA256SUMS").read_text().splitlines():
        match = re.fullmatch(r"([0-9a-f]{64})  (\S.*)", line)
        if not match:
            raise ValueError(f"Invalid checksum entry: {line!r}")
        digest, name = match.groups()
        if name.endswith(".tgz"):
            if name in checksums:
                raise ValueError(f"Duplicate checksum for {name}")
            checksums[name] = digest
    if checksums.keys() != solvers | {full}:
        raise ValueError(f"Unexpected or missing tarball checksums: {sorted(checksums)}")
    for name in expected:
        path = directory / name
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Invalid tarball: {name}")
        with path.open("rb") as stream:
            if hashlib.file_digest(stream, "sha256").hexdigest() != checksums[path.name]:
                raise ValueError(f"Checksum mismatch for {name}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    normalize = commands.add_parser("normalize", help="Normalize WASM and source map paths")
    normalize.add_argument("directories", type=Path, nargs="+")
    package_cmd = commands.add_parser("package", help="Write reproducible npm archives and SHA256SUMS")
    package_cmd.add_argument("output", type=Path)
    package_cmd.add_argument("archives", type=Path, nargs="+")
    verify = commands.add_parser("verify", help="Check downloaded tarballs against SHA256SUMS")
    verify.add_argument("directory", type=Path)
    verify.add_argument("artifact", choices=["npm-package", "npm-solver-packages", "github-release"])
    args = parser.parse_args()

    if args.command == "normalize":
        for directory in args.directories:
            if not directory.is_dir():
                parser.error(f"Missing runtime directory: {directory}")
            for path in directory.glob("*.wasm*"):
                normalize_runtime(path)
    elif args.command == "package":
        try:
            epoch = int(os.environ["SOURCE_DATE_EPOCH"])
        except (KeyError, ValueError):
            parser.error("package requires an integer SOURCE_DATE_EPOCH")
        release(args.output, args.archives, epoch)
    elif args.command == "verify":
        version = json.loads(Path("javascript/package.json").read_text())["version"]
        verify_tarballs(args.directory, args.artifact, version)


if __name__ == "__main__":
    main()
