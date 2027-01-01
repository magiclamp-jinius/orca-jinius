#!/bin/bash
# Everything compiled: once per Orca version. Swift tests run beside the slow installs.
set -euo pipefail
. "$(dirname "$0")/build-env.sh"
cd "$SRC"
step swift; swift test -j 3 --package-path native/computer-use-macos --filter 'OrcaPlusHostTests|AgentPeerSigningPolicyTests' > ../logs/swift.log 2>&1 & swift=$!
step mobile; (cd mobile && pnpm install --frozen-lockfile --ignore-scripts && pnpm run postinstall) > ../logs/mobile.log 2>&1
wait "$swift"; tail -3 ../logs/swift.log
step packages; pnpm build:packages
step native; pnpm build:native
step runtime; pnpm ensure:electron-runtime
node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --use-mock-keychain "$KIT/electron-check.cjs"
step wsl; pnpm build:wsl-guest
step cli; node config/scripts/cli-build/build-cli.mjs
node config/scripts/cli-build/verify-cli-bin.mjs --fix-executable --fix-package-json
step mobile-web; pnpm build:mobile-web
step done
