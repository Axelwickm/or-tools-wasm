import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import unittest

from release_artifacts import check_paths, normalize_runtime, verify_tarballs


CLI = [sys.executable, str(Path(__file__).with_name("release_artifacts.py"))]


class ReleaseArtifactsTest(unittest.TestCase):
    def test_requires_explicit_command(self):
        for args in ([], ["unknown"], ["package"], ["normalize"], ["verify", ".", "unknown"]):
            with self.subTest(args=args):
                result = subprocess.run(CLI + args, capture_output=True)
                self.assertEqual(result.returncode, 2)
                self.assertIn(b"usage:", result.stderr)

    def test_normalizes_archives_and_detects_changes(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            archive = root / "example.tgz"
            files = ["a.js", "b.wasm", "b.wasm.map"]
            epoch = 1700000000
            for index in range(2):
                with tarfile.open(archive, "w:gz") as tar:
                    for name in files:
                        entry = tarfile.TarInfo(f"package/{name}")
                        entry.mtime = index
                        entry.uid = index
                        entry.size = 3
                        tar.addfile(entry, io.BytesIO(b"abc"))
                subprocess.run(
                    CLI + ["package", root / str(index), archive],
                    env={**os.environ, "SOURCE_DATE_EPOCH": str(epoch)}, check=True,
                )
                files.reverse()

            first = root / "0"
            second = root / "1"
            self.assertEqual((first / archive.name).read_bytes(), (second / archive.name).read_bytes())
            with gzip.open(first / archive.name) as stream:
                stream.read()
                self.assertEqual(stream.mtime, epoch)
            with tarfile.open(first / archive.name) as tar:
                self.assertTrue(all(entry.mtime == epoch for entry in tar))
            check = ["sha256sum", "--check", "--quiet", str(first / "SHA256SUMS")]
            subprocess.run(check, cwd=second, check=True)
            for name in files:
                path = second / "example" / name
                path.write_bytes(b"changed")
                self.assertNotEqual(subprocess.run(check, cwd=second, capture_output=True).returncode, 0)
                path.write_bytes(b"abc")

    def test_verify_solver_downloads(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            manifest = root / "SHA256SUMS"
            solver = root / "routing.tgz"
            (root / "cp-sat.tgz").write_bytes(b"cp")
            solver.write_bytes(b"routing")

            def entry(name, data):
                return f"{hashlib.sha256(data).hexdigest()}  {name}\n"

            def verify():
                verify_tarballs(root, "npm-solver-packages", "1.0.0")

            other = entry("or-tools-wasm-1.0.0.tgz", b"full") + entry("cp-sat/a.js", b"js")
            partial = other + entry("cp-sat.tgz", b"cp")
            routing = entry("routing.tgz", b"routing")
            manifest.write_text(partial + routing)
            verify()
            solver.write_bytes(b"modified")
            for contents in (partial, partial + routing):
                manifest.write_text(contents)
                with self.assertRaises(ValueError):
                    verify()
            solver.write_bytes(b"routing")
            manifest.write_text(partial + routing * 2)
            with self.assertRaises(ValueError):
                verify()
            manifest.write_text(partial + routing)
            extra = root / "unexpected.tgz"
            extra.write_bytes(b"extra")
            with self.assertRaises(ValueError):
                verify()
            extra.unlink()
            solver.unlink()
            with self.assertRaises(ValueError):
                verify()

    def test_verify_github_release(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            archives = ["full/or-tools-wasm-1.0.0.tgz", "solvers/cp-sat.tgz", "solvers/routing.tgz"]
            with (root / "SHA256SUMS").open("w") as manifest:
                for name in archives:
                    path = root / name
                    path.parent.mkdir(exist_ok=True)
                    path.write_bytes(name.encode())
                    manifest.write(f"{hashlib.sha256(name.encode()).hexdigest()}  {path.name}\n")
            verify_tarballs(root, "github-release", "1.0.0")
            (root / archives[0]).write_bytes(b"modified")
            with self.assertRaises(ValueError):
                verify_tarballs(root, "github-release", "1.0.0")

    def test_runtime_paths(self):
        with tempfile.TemporaryDirectory() as temp:
            wasm = Path(temp) / "runtime.wasm"
            prefix = b"/emsdk/emscripten/lib/a.cpp"
            wasm.write_bytes(prefix)
            normalize_runtime(wasm)
            self.assertEqual(len(wasm.read_bytes()), len(prefix))
            self.assertFalse(wasm.read_bytes().startswith(b"/"))
            source_map = wasm.with_suffix(".wasm.map")
            source_map.write_text(json.dumps({"sources": [prefix.decode()]}))
            normalize_runtime(source_map)
            self.assertEqual(json.loads(source_map.read_text())["sources"], [wasm.read_text()])
            source_map.write_text('{"sources":["/tmp/build/a.cpp"]}')
            with self.assertRaises(ValueError):
                normalize_runtime(source_map)
        check_paths("runtime.js", b'HOME="/home/web_user"')
        for filename in ["runtime.js", "runtime.wasm", "runtime.wasm.map"]:
            for path in [b"/home/developer/project", b"/nix/store/tool", b"/build/source/file"]:
                with self.assertRaises(ValueError):
                    check_paths(filename, path)


if __name__ == "__main__":
    unittest.main()
