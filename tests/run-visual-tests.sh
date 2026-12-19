#!/data/data/com.termux/files/usr/bin/bash
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

FAIL=0

pass() {
  echo "PASS $1"
}

fail() {
  echo "FAIL $1"
  FAIL=1
}

OPTIONS="app/js/service-options-v2.js"

if [ -f "$OPTIONS" ]; then
  HASH="$(sha256sum "$OPTIONS" | awk '{print $1}')"

  if [ "$HASH" = "6a80f70794c00059bb071571233c19653e73b5442f5a39a77676cf2065214010" ]; then
    pass "service-options-v2 SHA256"
  else
    fail "service-options-v2 SHA256 changed"
  fi
else
  fail "service-options-v2.js missing"
fi

if [ -f "app/data/services.js" ]; then
  pass "service catalog exists"
else
  fail "service catalog missing"
fi

if [ -f "app/js/one-world-visual-root-final.js" ]; then
  pass "final visual root exists"
else
  fail "final visual root missing"
fi

if grep -q \
  'one-world-visual-root-final.js' \
  app/index.html; then
  pass "final visual root loaded"
else
  fail "final visual root not loaded"
fi

if grep -q \
  'service-experience-renderer-wave19.js' \
  app/index.html &&
   grep -q \
  'one-world-visual-root-final.js' \
  app/index.html; then

  RENDERER_LINE="$(
    grep -n \
      'service-experience-renderer-wave19.js' \
      app/index.html | tail -1 | cut -d: -f1
  )"

  ROOT_LINE="$(
    grep -n \
      'one-world-visual-root-final.js' \
      app/index.html | tail -1 | cut -d: -f1
  )"

  if [ "$ROOT_LINE" -gt "$RENDERER_LINE" ]; then
    pass "visual root loads after renderer"
  else
    fail "visual root ordering"
  fi
fi

if grep -RIlE \
  --include='*.js' \
  --include='*.html' \
  'one-world-service-visuals-v4/services/.*\.(png|jpg|jpeg|webp|gif)' \
  app 2>/dev/null | head -1 | grep -q .; then
  fail "raster service visual reference found"
else
  pass "no canonical raster service reference"
fi

echo

if [ "$FAIL" -eq 0 ]; then
  echo "ONE_WORLD_VISUAL_TESTS=PASS"
  exit 0
else
  echo "ONE_WORLD_VISUAL_TESTS=FAIL"
  exit 1
fi
