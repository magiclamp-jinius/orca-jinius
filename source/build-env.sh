# Shared by the build steps. The user's own apps and data folder are never touched here.
export ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export SRC="$ROOT/orca-src" KIT="$ROOT/kit" OUT="$ROOT/build"
export PATH="/opt/homebrew/opt/node@24/bin:/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
export ORCA_BACKGROUND_LAUNCH=1 CSC_IDENTITY_AUTO_DISCOVERY=false GIT_TERMINAL_PROMPT=0
export RUSTFLAGS="--remap-path-prefix=$HOME=/home --remap-path-prefix=$ROOT=/build"
export RUSTUP_TOOLCHAIN=1.101.0
export ORCA_LOCAL_BUILD_VERSION="1.4.324-local.jinius.1" CI=1
export ORCA_BUILD_COMMIT=d785a30f152398afcc3be6f59f7c3c41b3a38d4c
export ORCA_COMPUTER_MACOS_BUNDLE_ID=com.visionhub.orca-widths.computer-use
export ORCA_OFFICIAL_APP="$ROOT/official-1.4.324/Orca.app"
unset NODE_OPTIONS GH_TOKEN GITHUB_TOKEN
step(){ echo "== $* $(date +%T)"; }
