#!/bin/bash
# Orca-Jinius 설치와 업데이트. 대화와 설정은 건드리지 않습니다.
set -euo pipefail
TAG=v1.4.324-jinius.1
SHA=1c022c6a55e87eb9af2e695889d90d6b9c44a67865b1533056b089c8a75a6774
SIGNER='identifier "com.visionhub.orca-widths" and certificate leaf = H"38ffcc7cc0253cc9f37c013cf054d2e483bbe73f"'
URL="${ORCA_JINIUS_URL:-https://github.com/magiclamp-jinius/orca-jinius/releases/download/$TAG/Orca-Jinius-mac-arm64.zip}"
main(){
  stop(){ echo; echo "멈췄습니다: $*"; exit 1; }
  newer(){ [[ "$1" != "$2" && "$(printf '%s\n%s\n' "$1" "$2" | sort -V | tail -1)" = "$1" ]]; }
  [[ "$(uname -s)" = Darwin && "$(sysctl -n hw.optional.arm64 2>/dev/null)" = 1 ]] || stop "애플 실리콘(M1 이상) 맥에서만 됩니다."
  newer 13.4 "$(sw_vers -productVersion)" && stop "macOS 13.4 이상이 필요합니다."
  # 기존 Orca와 같은 데이터를 쓴다. 더 새 공식판이 쓰던 데이터를 옛 판으로 여는 일을 막는다.
  for app in /Applications/Orca.app "$HOME/Applications/Orca.app"; do
    [[ -d "$app" ]] || continue
    v=$(plutil -extract CFBundleShortVersionString raw "$app/Contents/Info.plist")
    newer "${v%%-*}" 1.4.324 && stop "이 맥의 공식 Orca($v)가 더 새 판입니다. 쓰던 데이터를 지키려고 설치하지 않았습니다. 담당자에게 알려 주세요."
  done
  dir="${ORCA_JINIUS_DIR:-/Applications}"
  [[ -w "$dir" ]] || { dir="$HOME/Applications"; mkdir -p "$dir"; }
  if [[ -z "${ORCA_JINIUS_DIR:-}" ]] && pgrep -f '/Applications/Orca(\+|-Jinius)?\.app/Contents/MacOS/Orca' >/dev/null; then
    stop "Orca가 켜져 있습니다. ⌘Q로 끄고 다시 실행해 주세요. (메뉴의 '완전히 종료'는 세션까지 끕니다)"
  fi
  tmp=$(mktemp -d "$dir/.orca-jinius.XXXXXXXX"); old=''; target="$dir/Orca-Jinius.app"
  # 도중에 멈추면 쓰던 앱을 되돌린다.
  trap '[[ -z "$old" || -e "$target" ]] || mv "$old" "$target"; /bin/rm -rf "${tmp:?}"' EXIT
  echo "내려받는 중 (약 270MB)"
  curl -fL --progress-bar -o "$tmp/app.zip" "$URL" || stop "내려받지 못했습니다. 인터넷 연결을 확인해 주세요."
  echo "$SHA  $tmp/app.zip" | shasum -a 256 -c - >/dev/null 2>&1 || stop "받은 파일이 원본과 다릅니다. 설치하지 않았습니다."
  ditto -x -k "$tmp/app.zip" "$tmp/new"
  codesign --verify --deep --strict -R="$SIGNER" "$tmp/new/Orca-Jinius.app" || stop "서명이 맞지 않습니다. 설치하지 않았습니다."
  if [[ -e "$target" ]]; then old="$HOME/.Trash/Orca-Jinius $(date +%m%d-%H%M%S).app"; mv "$target" "$old"; fi
  mv "$tmp/new/Orca-Jinius.app" "$target"
  old=''
  echo "설치했습니다: $target"
  [[ "${ORCA_JINIUS_OPEN:-1}" != 1 ]] || open "$target"
}
main
