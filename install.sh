#!/usr/bin/env bash
set -euo pipefail

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js (>=18) is required for installation." >&2
  exit 1
fi

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "Error: Node version is $NODE_MAJOR. Need Node >=18." >&2
  exit 1
fi

HERE="$(cd "$(dirname "${BASH_SOURCE[0]:-}")" 2>/dev/null && pwd)" || HERE=""
if [ -n "$HERE" ] && [ -f "$HERE/bin/install.js" ]; then
  exec node "$HERE/bin/install.js" "$@"
else
  if ! command -v npx >/dev/null 2>&1; then
    echo "Error: npx is required." >&2
    exit 1
  fi
  exec npx -y "github:ProxyAyush/Ponytail-Caveman" "$@"
fi
