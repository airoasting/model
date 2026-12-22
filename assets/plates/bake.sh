#!/bin/bash
# 카드에 쓰는 webp를 svg에서 굽는다. make-plates.mjs로 그림을 바꾼 뒤 실행한다. (Chrome, cwebp 필요)
# 네 장씩 동시에 굽는다. 임시 파일은 시스템 임시 폴더에 둔다.
cd "$(dirname "$0")" || exit 1
export CH="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}" T="$(mktemp -d)"
bake() {
  n="${1%.svg}"
  echo "<body style='margin:0'><img src='file://$PWD/$1' width=960 height=960 style='display:block'>" > "$T/$n.html"
  "$CH" --headless --user-data-dir="$T/$n" --no-first-run --hide-scrollbars --force-device-scale-factor=1 --window-size=960,960 --screenshot="$T/$n.png" "file://$T/$n.html" 2>/dev/null
  cwebp -quiet -q 68 -m 6 -resize 720 720 "$T/$n.png" -o "$n.webp"
}
export -f bake
printf '%s\n' *.svg | xargs -P 4 -I{} bash -c 'bake {}' || exit 1
ls -l *.webp | awk '{s+=$5} END {print NR"장", int(s/1024)"KB"}'
python3 embed.py
