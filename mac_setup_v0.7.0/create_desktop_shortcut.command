#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
DESKTOP_DIR="$HOME/Desktop"
TARGET="$ROOT_DIR/run_mac.command"
SHORTCUT="$DESKTOP_DIR/AFM Quick Viewer.command"

cat > "$SHORTCUT" <<EOF
#!/bin/bash
set -euo pipefail
exec "$TARGET"
EOF

chmod +x "$SHORTCUT"
echo "Created shortcut: $SHORTCUT"
