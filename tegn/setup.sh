#!/usr/bin/env bash
# Henter håndsporingen (ca. 28 MB, kun første gang) og starter appen.
# Kør:  bash tegn/setup.sh          (HENT_KUN=1 for at springe serveren over)
set -euo pipefail
cd "$(dirname "$0")"

MP_VERSION=1.5.0
MODELS=https://storage.googleapis.com/mediapipe-models
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

sha() { if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }
fetch() { # url fil sha256
  curl -fL --retry 3 --progress-bar "$1" -o "$2"
  [ "$(sha "$2")" = "$3" ] || { echo "Forkert kontrolsum for $1. Stopper." >&2; exit 1; }
}

if [ ! -f vendor/.version ] || [ "$(cat vendor/.version)" != "$MP_VERSION" ]; then
  echo "==> Henter håndsporing"
  fetch "https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-$MP_VERSION.tgz" "$TMP/mp.tgz" \
    a7c5ae711487d0d68b30d8d725d8fd468f89b3573a80d37d22879cab57db1350
  fetch "$MODELS/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task" "$TMP/hand_landmarker.task" \
    fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1
  fetch "$MODELS/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task" "$TMP/pose_landmarker_lite.task" \
    59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a
  tar -xzf "$TMP/mp.tgz" -C "$TMP"
  mkdir -p vendor/wasm
  cp "$TMP/package/vision_bundle.mjs" "$TMP/package/LICENSE" "$TMP"/*.task vendor/
  cp "$TMP"/package/wasm/vision_wasm_* vendor/wasm/
  echo "$MP_VERSION" > vendor/.version
fi

[ -n "${HENT_KUN:-}" ] && exit 0
trap - EXIT; rm -rf "$TMP"
exec python3 server.py
