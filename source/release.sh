#!/bin/bash
# The packaged app as a download: a copy without this Mac's folder names, signed again. Uploads nothing.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")" && pwd)
SRC_APP="$ROOT/build/dist/mac-arm64/Orca-Jinius.app"; OUT="$ROOT/build/release"; APP="$OUT/Orca-Jinius.app"
/bin/rm -rf "$OUT"; mkdir -p "$OUT"
cp -cR "$SRC_APP" "$APP"
# Only speeds up the first start; the app makes its own.
/bin/rm -rf "$APP/Contents/Resources/node-compile-cache"
while IFS= read -r f; do chmod u+w "$f"; strip -S -x "$f" 2>/dev/null; done < <(find "$APP" -path '*/node-pty/build/Release/*' -type f \( -name pty.node -o -name spawn-helper \))
/bin/bash "$ROOT/kit/sign.sh" "$APP" 2>/dev/null
codesign --verify --deep --strict "$APP"
if LC_ALL=C /usr/bin/grep -rlF "$HOME" "$APP"; then echo "this Mac's folder name is still inside"; exit 1; fi
ditto -c -k --norsrc --keepParent "$APP" "$OUT/Orca-Jinius-mac-arm64.zip"
(cd "$OUT" && shasum -a 256 Orca-Jinius-mac-arm64.zip | tee Orca-Jinius-mac-arm64.zip.sha256)
ls -lh "$OUT"
