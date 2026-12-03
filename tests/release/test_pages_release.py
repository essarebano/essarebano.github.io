import hashlib
import io
import json
from pathlib import Path
import stat
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from zipfile import ZipFile, ZipInfo


SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "pages_release.py"
sys.path.insert(0, str(SCRIPT.parent))
from pages_release import smoke, verify_entries


SOURCE_SHA = "a" * 40
RUN_URL = "https://github.com/essarebano/essarebano.github.io/actions/runs/1"


class PagesReleaseTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.public = self.root / "dist"
        self.public.mkdir()
        self.files = {
            "index.html": b"<h1>Desktop</h1>",
            "404.html": b"<h1>Page not found</h1>",
            ".well-known/site": b"public metadata",
            "projects/example/index.html": b"<h1>Example</h1>",
            "assets/font.woff2": b"\x00\x01\x02",
        }
        for name, contents in self.files.items():
            path = self.public / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(contents)
        self.bundle = self.root / "bundle"
        self.destination = self.root / "restored"

    def invoke(self, *args, success=True):
        result = subprocess.run(
            [sys.executable, str(SCRIPT), *map(str, args)], capture_output=True, text=True
        )
        self.assertEqual(result.returncode == 0, success, result.stderr)
        return result.stdout + result.stderr

    def pack(self):
        self.invoke("pack", self.public, self.bundle, SOURCE_SHA, RUN_URL)

    def restore(self, sha=SOURCE_SHA, success=True):
        return self.invoke("restore", self.bundle, sha, self.destination, success=success)

    def rehash(self):
        archive = self.bundle / "pages-site.zip"
        checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
        (self.bundle / "SHA256SUMS").write_text(f"{checksum}  pages-site.zip\n")

    def test_restores_exact_tested_file_bytes(self):
        self.pack()
        self.restore()
        self.assertEqual(
            {path.relative_to(self.destination).as_posix(): path.read_bytes()
             for path in self.destination.rglob("*") if path.is_file()},
            self.files,
        )
        metadata = json.loads((self.bundle / "build.json").read_text())
        self.assertEqual(metadata["source_sha"], SOURCE_SHA)
        self.assertEqual(metadata["workflow_run"], RUN_URL)

    def test_smoke_checks_nested_html_and_the_native_404_response(self):
        self.pack()
        origin = "https://pages.example"
        routes = {
            origin + "/": ("index.html", 200),
            origin + "/projects/example/": ("projects/example/index.html", 200),
            origin + "/.pages-rollback-missing/": ("404.html", 404),
        }

        def response_for(url, timeout):
            file, status = routes[url]
            body = io.BytesIO(self.files[file])
            if status == 404:
                raise HTTPError(url, status, "Not Found", {}, body)
            body.status = status
            return body

        with ZipFile(self.bundle / "pages-site.zip") as archive:
            with patch("pages_release.urlopen", side_effect=response_for) as requests:
                smoke(archive, verify_entries(archive), origin)
        self.assertEqual({call.args[0] for call in requests.call_args_list}, set(routes))

    def test_archive_is_reproducible(self):
        self.pack()
        second = self.root / "second"
        self.invoke("pack", self.public, second, SOURCE_SHA, RUN_URL)
        self.assertEqual(
            (self.bundle / "pages-site.zip").read_bytes(),
            (second / "pages-site.zip").read_bytes(),
        )

    def test_rejects_checksum_mismatch_and_leaves_destination_absent(self):
        self.pack()
        with (self.bundle / "pages-site.zip").open("ab") as archive:
            archive.write(b"corrupt")
        self.assertIn("checksum", self.restore(success=False).lower())
        self.assertFalse(self.destination.exists())

    def test_rejects_missing_archive(self):
        self.pack()
        (self.bundle / "pages-site.zip").unlink()
        self.assertIn("pages-site.zip", self.restore(success=False))
        self.assertFalse(self.destination.exists())

    def test_rejects_wrong_source_sha(self):
        self.pack()
        self.assertIn("SHA", self.restore(sha="b" * 40, success=False))
        self.assertFalse(self.destination.exists())

    def test_rejects_paths_outside_the_destination_even_with_a_valid_digest(self):
        self.pack()
        with ZipFile(self.bundle / "pages-site.zip", "a") as archive:
            archive.writestr("../escape", b"must not be extracted")
        self.rehash()
        self.assertIn("unsafe archive", self.restore(success=False).lower())
        self.assertFalse((self.root / "escape").exists())
        self.assertFalse(self.destination.exists())

    def test_rejects_symlinks_even_with_a_valid_digest(self):
        self.pack()
        link = ZipInfo("out")
        link.create_system = 3
        link.external_attr = (stat.S_IFLNK | 0o777) << 16
        with ZipFile(self.bundle / "pages-site.zip", "a") as archive:
            archive.writestr(link, b"../escape")
        self.rehash()
        self.assertIn("unsafe archive", self.restore(success=False).lower())
        self.assertFalse(self.destination.exists())

    def test_rejects_files_that_pages_excludes(self):
        (self.public / ".git").write_text("repository pointer")
        error = self.invoke("pack", self.public, self.bundle, SOURCE_SHA, RUN_URL, success=False)
        self.assertIn("excluded by GitHub Pages", error)

    def test_refuses_to_replace_an_existing_build(self):
        self.pack()
        self.destination.mkdir()
        sentinel = self.destination / "index.html"
        sentinel.write_text("existing build")
        self.restore(success=False)
        self.assertEqual(sentinel.read_text(), "existing build")


if __name__ == "__main__":
    unittest.main()
