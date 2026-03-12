#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

LATEST_DIR="$(
  find "$ROOT_DIR" -maxdepth 1 -type d -name 'mac_setup_v*' -print \
    | sed 's#///*#/#g' \
    | sort -V \
    | tail -n 1
)"

if [ -z "$LATEST_DIR" ]; then
  echo "No mac_setup_v* directory found in $ROOT_DIR"
  exit 1
fi

ln -sfn "$(basename "$LATEST_DIR")" "$ROOT_DIR/mac_setup_latest"
exec "$ROOT_DIR/mac_setup_latest/run_mac.command"
