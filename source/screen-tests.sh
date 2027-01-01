#!/bin/bash
# The app built for tests, driven in hidden windows: each test with its own copy, home and data folder.
#   screen-tests.sh build | screen-tests.sh run [test ...]
set -euo pipefail
. "$(dirname "$0")/build-env.sh"
export NODE_ENV=development ORCA_E2E_HEADLESS=1
T="$OUT/tests"
# One test copies node to stand in for an agent: Homebrew's cannot run from another place.
TEST_PATH="$HOME/.hermes/node/bin:$PATH"
if [[ "${1:-run}" = build ]]; then
  cd "$SRC"
  step e2e-build
  /bin/rm -rf "$OUT/fixture"; mkdir -p "$OUT/fixture/out"
  VITE_EXPOSE_STORE=1 node_modules/.bin/electron-vite build --mode e2e
  cp -R out/. "$OUT/fixture/out/"
  cp package.json "$OUT/fixture/"
  for i in node_modules resources config src; do ln -s "$SRC/$i" "$OUT/fixture/$i"; done
  exit
fi
shift || true
tests=("$@"); [[ ${#tests[@]} -gt 0 ]] || tests=(overlap multi-window chords cycle finished question dock expand blank jinius)
mkdir -p "$T"
cp "$KIT"/*.cjs "$T/"
sed -i '' 's/i<160/i<400/;s/55000/95000/;s/85000/125000/' "$T"/{overlap,multi-window,chords,cycle,finished,question,dock,expand,blank,jinius,demo}.cjs
run_test(){
  local t=$1 fix="$T/fixture-$1" p code start
  /bin/rm -rf "${fix:?}"; cp -cR "$OUT/fixture" "$fix"
  printf '\nrequire("../../../%s.cjs");\n' "$t" >> "$fix/out/main/index.js"
  for start in 1 2 3; do
    p=$(mktemp -d /tmp/ow-test.XXXXXXXX); mkdir -p "$p/home/sample"
    git -C "$p/home/sample" init -q
    git -C "$p/home/sample" -c user.name=Fixture -c user.email=fixture@example.invalid commit --allow-empty -qm fixture
    (cd "$SRC" && node_modules/.bin/bun -e "import { getE2ECompletedOnboardingProfile } from './tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile';const p=getE2ECompletedOnboardingProfile();p.settings.telemetry.optedIn=false;console.log(JSON.stringify(p))") > "$p/orca-data.json"
    (cd "$fix" && env -i PATH="$TEST_PATH" SHELL=/bin/zsh TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 HOME="$p/home" USERPROFILE="$p/home" ORCA_E2E_USER_DATA_DIR="$p" ORCA_E2E_HOME_DIR="$p/home" ORCA_DISABLE_MACOS_LOGIN_SHELL=1 NODE_ENV=development ORCA_E2E_HEADLESS=1 ORCA_BACKGROUND_LAUNCH=1 \
      node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --password-store=basic --use-mock-keychain "$PWD" -ApplePersistenceIgnoreState YES) > "$T/$t.log" 2>&1 && code=0 || code=$?
    mkdir -p "$T/shots"; for f in "$p"/*.png; do [[ -e "$f" ]] && cp "$f" "$T/shots/$t-$(basename "$f")"; done
    echo "$p" >> "$T/homes"
    grep -q '^TEST_FAIL Error: window$' "$T/$t.log" || break
    sleep 8
  done
  if [[ $code = 0 ]] && grep -q '^TEST_PASS ' "$T/$t.log" && ! grep -q TEST_FAIL "$T/$t.log"; then echo "PASS $t"; else echo "FAIL $t ($code): $(grep -m1 TEST_FAIL "$T/$t.log" | cut -c1-600)"; fi
}
i=0
for t in "${tests[@]}"; do
  run_test "$t" & i=$((i+1))
  [[ $((i%3)) = 0 ]] && { wait; pkill -f "$OUT/tests/fixture-.*lectron" || true; }
done
wait
# Only the helpers of these test apps, which run from this folder's own Electron.
pkill -f "$SRC/node_modules/.*lectron" || true
sleep 1
while read -r p; do case "$p" in /tmp/ow-test.????????) /bin/rm -rf "$p" 2>/dev/null || true;; esac; done < "$T/homes"; : > "$T/homes"
