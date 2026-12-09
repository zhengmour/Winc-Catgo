"""Assemble the first-install ZIP and the update ZIP from verified build artifacts."""
import argparse
import hashlib
import shutil
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

BINARIES = (
    "winc.exe", "winc-pty.exe", "WebView2Loader.dll",
    "winc-server-Linux-x86_64", "winc-server-Linux-aarch64",
)
REMOTE = "catgo-linux-x86_64-py312.tar.gz"


def write_tree(archive, root, prefix):
    for source in sorted(root.rglob("*")):
        if source.is_file():
            archive.write(source, prefix + source.relative_to(root).as_posix())


def windows_runtime(runtime, output):
    required = (runtime / "python.exe", runtime / "Lib/site-packages/catgo/web/index.html")
    if not all(path.is_file() for path in required):
        raise ValueError("Catgo Windows runtime does not contain Python and the web preview")
    with ZipFile(output, "w", ZIP_DEFLATED, compresslevel=3) as archive:
        write_tree(archive, runtime, "catgo-runtime/")


def packages(winc, win_runtime, linux_runtime, version, ws):
    ws.mkdir(parents=True, exist_ok=True)
    layout = ws / "bootstrap"
    runtime = layout / "catgo-bundles" / version
    remote = runtime / "catgo-remote"
    remote.mkdir(parents=True, exist_ok=False)
    with ZipFile(win_runtime) as archive:
        archive.extractall(runtime)
    shutil.copyfile(linux_runtime, remote / REMOTE)
    with linux_runtime.open("rb") as source:
        checksum = hashlib.file_digest(source, "sha256").hexdigest()
    (remote / (REMOTE + ".sha256")).write_text(checksum, encoding="ascii")
    for name in (*BINARIES, "LICENSE", "NOTICE"):
        shutil.copyfile(winc / name, layout / name)
    (layout / "winc-installation").write_text("catgo-portable", encoding="ascii")
    (layout / "data").mkdir()
    (layout / "data/README.txt").write_text("Winc stores portable settings in this folder.\n", encoding="utf-8")
    runtime_zip = ws / f"catgo-bundle-{version}.zip"
    with ZipFile(runtime_zip, "w", ZIP_DEFLATED, compresslevel=3) as archive:
        write_tree(archive, runtime, "")
    with ZipFile(ws / "update.zip", "w", ZIP_DEFLATED, compresslevel=3) as archive:
        for name in BINARIES:
            archive.write(layout / name, name)
        archive.write(runtime_zip, runtime_zip.name, compress_type=ZIP_STORED)
    with ZipFile(ws / "Winc-Catgo-Portable-windows-x64.zip", "w", ZIP_DEFLATED, compresslevel=3) as archive:
        write_tree(archive, layout, "Winc-Catgo/")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(required=True)
    windows = commands.add_parser("windows-runtime")
    windows.add_argument("runtime", type=Path)
    windows.add_argument("output", type=Path)
    windows.set_defaults(function=windows_runtime)
    bundle = commands.add_parser("packages")
    bundle.add_argument("winc", type=Path)
    bundle.add_argument("win_runtime", type=Path)
    bundle.add_argument("linux_runtime", type=Path)
    bundle.add_argument("version")
    bundle.add_argument("ws", type=Path)
    bundle.set_defaults(function=packages)
    arguments = vars(parser.parse_args())
    arguments.pop("function")(**arguments)


if __name__ == "__main__":
    main()
