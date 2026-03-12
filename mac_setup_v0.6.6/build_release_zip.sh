#!/bin/bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
PKG_NAME="$(basename "$ROOT_DIR")"
OUT_ZIP="$ROOT_DIR/../${PKG_NAME}.zip"

cd "$(dirname "$ROOT_DIR")"
rm -f "$OUT_ZIP"
zip -r "$OUT_ZIP" "$PKG_NAME" -x "*/__pycache__/*" "*/.DS_Store"

echo "Created release asset: $OUT_ZIP"
