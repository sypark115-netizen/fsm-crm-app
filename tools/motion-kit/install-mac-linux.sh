#!/usr/bin/env bash
# motion-kit 설치 스크립트 (macOS / Linux)
# 실행: bash install-mac-linux.sh [--with-remotion]
# Windows 스크립트와 같은 일을 한다 (install-windows.ps1 머리말 참고).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SKILLS="$HOME/.claude/skills"
TMP="${TMPDIR:-/tmp}/motion-kit-src"
WITH_REMOTION=0; [ "${1:-}" = "--with-remotion" ] && WITH_REMOTION=1
step() { printf '\n== %s\n' "$1"; }
has() { command -v "$1" >/dev/null 2>&1; }

step "1/5 필수 프로그램 확인"
need_node=1
if has node; then
  IFS=. read -r maj min _ <<<"$(node -v | tr -d v)"
  if [ "$maj" -gt 22 ] || { [ "$maj" -eq 22 ] && [ "$min" -ge 19 ]; }; then need_node=0; fi
fi
if [ "$(uname)" = "Darwin" ] && has brew; then
  [ $need_node = 1 ] && brew install node
  has git || brew install git
  has ffmpeg || brew install ffmpeg
else
  [ $need_node = 1 ] && echo "!! Node.js 22.19 이상을 설치하세요 (https://nodejs.org)"
  has ffmpeg || echo "!! ffmpeg 를 설치하세요 (예: sudo apt install ffmpeg)"
  has git || echo "!! git 을 설치하세요"
fi

step "2/5 Claude Code 플러그인 (HyperFrames, Bang Motion)"
if has claude; then
  claude plugin marketplace add heygen-com/hyperframes
  claude plugin install hyperframes@hyperframes
  claude plugin marketplace add bangtutorial/bang-motion
  claude plugin install bang-motion@bang-motion
else
  echo "!! claude 명령이 없습니다. Claude Code 안에서 /plugin marketplace add heygen-com/hyperframes → /plugin install hyperframes@hyperframes (bang-motion 도 동일)"
fi

step "3/5 kinetic-typography 스킬"
mkdir -p "$SKILLS" "$TMP"
rm -rf "$TMP/kt" && git clone --depth 1 https://github.com/iart-ai/kinetic-typography-skills "$TMP/kt"
rm -rf "$SKILLS/kinetic-typography" && cp -R "$TMP/kt/skills/kinetic-typography" "$SKILLS/"

step "4/5 film-frame-keyword 스킬 + Pretendard 폰트"
rm -rf "$SKILLS/film-frame-keyword" && cp -R "$HERE/skills/film-frame-keyword" "$SKILLS/"
F="$SKILLS/film-frame-keyword/assets/fonts"; mkdir -p "$F"
BASE=https://raw.githubusercontent.com/orioncactus/pretendard/main/packages/pretendard/dist/web/static/woff2
for w in ExtraBold Medium; do curl -fsSL -o "$F/Pretendard-$w.woff2" "$BASE/Pretendard-$w.woff2"; done
curl -fsSL -o "$F/OFL-LICENSE.txt" https://raw.githubusercontent.com/orioncactus/pretendard/main/LICENSE

step "5/5 (선택) Remotion 스킬"
if [ $WITH_REMOTION = 1 ]; then
  rm -rf "$TMP/rm" && git clone --depth 1 https://github.com/remotion-dev/skills "$TMP/rm"
  for d in "$TMP/rm/skills"/*/; do n=$(basename "$d"); rm -rf "$SKILLS/$n"; cp -R "$d" "$SKILLS/$n"; done
else echo "건너뜀 (--with-remotion 으로 설치)"; fi

echo; echo "완료. Claude Code 를 새로 시작한 뒤 '/film-frame-keyword' 를 호출하세요."
