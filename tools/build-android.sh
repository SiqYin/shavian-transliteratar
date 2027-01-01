#!/usr/bin/env bash
# Stage the web app into the Android WebView bundle and build the release APK.
# Usage: tools/build-android.sh [gradle args...]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
STAGE="android/app/src/main/assets/www"
mkdir -p "$STAGE/data"
cp index.html manifest.webmanifest icon.svg icon-maskable.svg icon-192.png icon-512.png "$STAGE/"
cp -r web "$STAGE/"
cp data/noto-sans-shavian.woff2 "$STAGE/data/"
cp -r licenses LICENSE THIRD_PARTY_NOTICES.md "$STAGE/"
cd android
exec gradle assembleRelease --no-daemon "$@"
