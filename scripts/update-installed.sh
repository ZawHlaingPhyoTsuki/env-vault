#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEB="$(ls -t "$ROOT"/src-tauri/target/release/bundle/deb/EnvVault_*_amd64.deb 2>/dev/null | head -n1 || true)"

if [[ -z "$DEB" ]]; then
  echo "No .deb bundle found. Build first: pnpm tauri build" >&2
  exit 1
fi

echo "Installing: $DEB"
sudo apt install "$DEB"
