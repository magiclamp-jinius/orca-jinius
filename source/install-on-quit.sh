#!/bin/bash
# Puts the packaged Orca-Jinius in place once the running one has been quit, and opens it. Never quits an app itself.
# The app that was there is kept in build/previous. Nothing in the data folder is touched.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")" && pwd)
NEW="$ROOT/build/dist/mac-arm64/Orca-Jinius.app"
APP="${INSTALL_APP:-/Applications/Orca-Jinius.app}"
STAGED="$(dirname "$APP")/.Orca-Jinius.staged.app"
KEEP="$ROOT/build/previous/Orca-Jinius-$(date +%m%d-%H%M%S).app"
running(){ pgrep -f "^$APP/Contents/" >/dev/null; }

codesign --verify --deep --strict "$NEW"
[[ ! -e "$STAGED" ]] || { echo "staged copy already there: $STAGED"; exit 1; }
mkdir -p "$ROOT/build/previous"
cp -cR "$NEW" "$STAGED"
trap '[[ -e "$APP" ]] || mv "$KEEP" "$APP"' EXIT
echo "ready; waiting for quit"
quiet=0
while (( quiet < 3 )); do if running; then quiet=0; else quiet=$((quiet+1)); fi; sleep 1; done
mv "$APP" "$KEEP"
mv "$STAGED" "$APP"
codesign --verify --deep --strict "$APP" || { mv "$APP" "$STAGED"; mv "$KEEP" "$APP"; echo "signature failed; old app is back"; exit 1; }
echo "installed $(date +%T); old app kept at $KEEP"
if [[ "${INSTALL_OPEN:-1}" = 1 ]] && ! pgrep -f '^/Applications/Orca\+?\.app/Contents/MacOS/Orca' >/dev/null; then
  # A clean environment, as from the Dock: `open` hands down the caller's.
  env -i HOME="$HOME" USER="$USER" PATH=/usr/bin:/bin:/usr/sbin:/sbin open "$APP" && echo opened
fi
