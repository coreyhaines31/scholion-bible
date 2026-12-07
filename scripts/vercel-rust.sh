#!/usr/bin/env bash
set -euo pipefail

if [[ "${VERCEL:-}" != "1" ]]; then
  exit 0
fi

if [[ ! -x "$HOME/.cargo/bin/rustup" ]]; then
  scholion_rust_installer="$(mktemp)"
  curl --proto '=https' --tlsv1.2 -fsS --retry 3 https://sh.rustup.rs -o "$scholion_rust_installer"
  sh "$scholion_rust_installer" -y --no-modify-path --profile minimal --default-toolchain 1.100.1 --target wasm32-unknown-unknown
fi

"$HOME/.cargo/bin/rustup" toolchain install 1.100.1 --profile minimal --component clippy --component rustfmt --target wasm32-unknown-unknown
