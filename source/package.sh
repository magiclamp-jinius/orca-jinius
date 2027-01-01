#!/bin/bash
# The app itself, into build/dist. Nothing is installed and no running app is touched.
set -euo pipefail
. "$(dirname "$0")/build-env.sh"
export ORCA_COMPUTER_MACOS_BUNDLE_ID=com.visionhub.orca-widths.computer-use
cd "$SRC"
test -z "$(git status --porcelain)" || { echo "uncommitted changes"; exit 1; }
step helper; node config/scripts/native-build/macos/build-computer-macos.mjs
step renderer; node_modules/.bin/electron-vite build
pnpm build:web-from-renderer:manifest
cp "$KIT"/{local-mac-builder,include-template}.cjs "$OUT/"
/bin/rm -rf "$OUT/dist"
step package; node_modules/.bin/electron-builder --config "$OUT/local-mac-builder.cjs" --mac --arm64 --dir --publish never -c.directories.output="$OUT/dist"
cd "$OUT"
step template; node include-template.cjs --install
app="dist/mac-arm64/Orca-Jinius.app"
cp "$SRC/LICENSE" "$app/Contents/Resources/LICENSE-Orca.txt"
cp "$ROOT/kit-upstream/LICENSE" "$app/Contents/Resources/LICENSE-OrcaPlus.txt"
cp "$KIT/PretendardVariable-LICENSE.txt" "$app/Contents/Resources/LICENSE-Pretendard.txt"
step sign; /bin/bash "$KIT/sign.sh" "$app"
codesign --verify --deep --strict "$app"
test "$(plutil -extract CFBundleIdentifier raw "$app/Contents/Resources/Orca Computer Use.app/Contents/Info.plist")" = "$ORCA_COMPUTER_MACOS_BUNDLE_ID"
test "$(plutil -extract CFBundleIdentifier raw "$app/Contents/Info.plist")" = com.visionhub.orca-widths
grep -Fq 'ELECTRON="$CONTENTS/MacOS/Orca-Jinius"' "$app/Contents/Resources/bin/orca"
test -x "$app/Contents/MacOS/Orca-Jinius"; test -d "$app/Contents/Frameworks/Orca-Jinius Helper.app"
step verified
