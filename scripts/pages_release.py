"""Package and restore the exact static files that passed Pages validation."""

import argparse
from hashlib import file_digest
import json
from pathlib import Path, PurePosixPath
import re
import stat
import sys
import tempfile
import time
from urllib.error import HTTPError
from urllib.parse import quote, urlparse
from urllib.request import urlopen
from zipfile import BadZipFile, ZIP_DEFLATED, ZipFile, ZipInfo


ARCHIVE = "pages-site.zip"
EXCLUDED_NAMES = {".git", ".github"}


def sha256(path):
    with path.open("rb") as stream:
        return file_digest(stream, "sha256").hexdigest()


def require_sha(value):
    if not re.fullmatch(r"[0-9a-f]{40}", value):
        raise ValueError("Use the full lowercase build SHA.")
    return value


def pack(source, bundle, sha, run_url):
    if not (source / "index.html").is_file():
        raise ValueError("The tested build must contain index.html.")
    paths = sorted(source.rglob("*"))
    if any(path.is_symlink() for path in paths):
        raise ValueError("The tested build must not contain symbolic links.")
    if any(path.name in EXCLUDED_NAMES for path in paths):
        raise ValueError("The tested build contains files excluded by GitHub Pages.")
    bundle.mkdir()
    with ZipFile(bundle / ARCHIVE, "w", compression=ZIP_DEFLATED) as archive:
        for path in paths:
            if path.is_file():
                entry = ZipInfo(path.relative_to(source).as_posix())
                entry.create_system = 3
                entry.external_attr = (stat.S_IFREG | 0o644) << 16
                archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
    (bundle / "SHA256SUMS").write_text(f"{sha256(bundle / ARCHIVE)}  {ARCHIVE}\n")
    (bundle / "build.json").write_text(
        json.dumps({"source_sha": sha, "workflow_run": run_url}, indent=2) + "\n"
    )


def verified_path(bundle, sha):
    metadata = json.loads((bundle / "build.json").read_text())
    if metadata.get("source_sha") != sha:
        raise ValueError("The archive source SHA does not match the approved SHA.")
    archive_path = bundle / ARCHIVE
    if (bundle / "SHA256SUMS").read_text() != f"{sha256(archive_path)}  {ARCHIVE}\n":
        raise ValueError("The Pages archive checksum does not match.")
    return archive_path


def verify_entries(archive):
    names = set()
    for entry in archive.infolist():
        name = entry.filename
        path = PurePosixPath(name)
        if (
            not name
            or name in names
            or path.is_absolute()
            or ".." in path.parts
            or EXCLUDED_NAMES.intersection(path.parts)
            or "\\" in name
            or ":" in name
            or name != entry.orig_filename
            or name != path.as_posix()
            or not stat.S_ISREG(entry.external_attr >> 16)
        ):
            raise ValueError(f"Unsafe archive entry {name!r}.")
        names.add(name)
    if "index.html" not in names:
        raise ValueError("The Pages archive must contain index.html.")
    if any(
        parent.as_posix() in names
        for name in names
        for parent in PurePosixPath(name).parents
    ):
        raise ValueError("Unsafe archive with overlapping file and directory names.")
    return names


def restore(archive, destination):
    if destination.exists():
        raise FileExistsError(f"Restore destination already exists: {destination}")
    with tempfile.TemporaryDirectory(dir=destination.parent) as directory:
        staging = Path(directory) / "verified-site"
        staging.mkdir()
        archive.extractall(staging)
        staging.rename(destination)


def smoke(archive, names, site_url):
    origin = urlparse(site_url)
    if origin.scheme != "https" or not origin.hostname:
        raise ValueError("Use the HTTPS Pages deployment URL.")
    base_url = site_url.rstrip("/") + "/"
    pages = {}
    for name in sorted(names):
        if not name.endswith(".html") or name == "404.html":
            continue
        route = (
            name.removesuffix("index.html")
            if name == "index.html" or name.endswith("/index.html")
            else name
        )
        pages[base_url + quote(route)] = (200, archive.read(name))

    if "404.html" in names:
        pages[base_url + ".pages-rollback-missing/"] = (404, archive.read("404.html"))

    for attempt in range(12):
        for url, (status, expected) in pages.items():
            try:
                try:
                    response = urlopen(url, timeout=10)
                except HTTPError as error:
                    response = error
                with response:
                    if response.status == status and response.read(len(expected) + 1) == expected:
                        continue
            except OSError:
                pass
            break
        else:
            print(f"Verified {len(pages)} live HTML routes against the restored archive.")
            return
        if attempt < 11:
            time.sleep(5)
    raise ValueError(f"Live Pages content did not match the restored archive at {url}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    packing = commands.add_parser("pack")
    packing.add_argument("source", type=Path)
    for command in (packing, commands.add_parser("verify"), commands.add_parser("restore"), commands.add_parser("smoke")):
        command.add_argument("bundle", type=Path)
        command.add_argument("sha", type=require_sha)
    packing.add_argument("run_url")
    commands.choices["restore"].add_argument("destination", type=Path)
    commands.choices["smoke"].add_argument("site_url")
    args = parser.parse_args()

    try:
        if args.command == "pack":
            pack(args.source, args.bundle, args.sha, args.run_url)
            return
        with ZipFile(verified_path(args.bundle, args.sha)) as archive:
            names = verify_entries(archive)
            if args.command == "restore":
                restore(archive, args.destination)
            elif args.command == "smoke":
                smoke(archive, names, args.site_url)
    except (OSError, ValueError, KeyError, AttributeError, BadZipFile) as error:
        sys.exit(str(error))


if __name__ == "__main__":
    main()
