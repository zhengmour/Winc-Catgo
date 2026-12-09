#!/usr/bin/env bash
set -euo pipefail

winc_tag=$1
catgo_tag=$2
worktree=$3
git clone --no-checkout -- https://github.com/DEEIX-AI/Winc.git "$worktree"
git -C "$worktree" checkout --detach "refs/tags/$winc_tag"
git -C "$worktree" apply --3way "$PWD/patches/winc-catgo.patch"
python3 - "$worktree" "$catgo_tag" <<'PY'
import re
import sys
from pathlib import Path

root = Path(sys.argv[1])
version = sys.argv[2].removeprefix('v')
assert re.fullmatch(r'\d+\.\d+\.\d+', version)
program = root / 'crates/winc-app/src/app/catgo_load.py'
source, replacements = re.subn(
    r'^CATGO_VERSION = "[^"]+"$', f'CATGO_VERSION = "{version}"',
    program.read_text(encoding='utf-8'), flags=re.MULTILINE,
)
if replacements != 1:
    raise SystemExit('Expected one Catgo version setting in the preview service')
program.write_text(source, encoding='utf-8')
PY
