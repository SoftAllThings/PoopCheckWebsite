#!/usr/bin/env bash
# Render every mockup that build.py wrote into out/ as a 2x PNG with a
# transparent background. Needs Google Chrome.
set -euo pipefail
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
python3 build.py | while read -r name height; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --default-background-color=00000000 --allow-file-access-from-files \
    --window-size=422,"$height" --screenshot="$PWD/out/$name.png" "file://$PWD/out/$name.html" 2>/dev/null
  echo "out/$name.png"
done
