#!/usr/bin/env bash
set -euo pipefail

DOMAIN="accrua.ovlelab.com"
APP_PORT="${APP_PORT:-4110}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "==> 1. Verifying DNS for ${DOMAIN}..."
dig +short "${DOMAIN}" || true

echo "==> 2. Installing Caddy (if missing)..."
if ! command -v caddy >/dev/null 2>&1; then
  sudo apt-get update -y
  sudo apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  sudo apt-get update -y
  sudo apt-get install -y caddy
fi

echo "==> 3. Installing Caddyfile for https://${DOMAIN} -> 127.0.0.1:${APP_PORT}..."
sudo cp "${SCRIPT_DIR}/Caddyfile" /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl enable caddy
sudo systemctl restart caddy

echo "==> 4. Building Soroban Wasm and running Rust tests..."
if command -v stellar >/dev/null 2>&1; then
  (cd "${REPO_DIR}" && stellar contract build)
fi
if command -v cargo >/dev/null 2>&1; then
  (cd "${REPO_DIR}" && cargo test --workspace)
fi

echo "==> 5. Building Next.js standalone app with NEXT_PUBLIC_APP_URL=https://${DOMAIN}..."
cd "${REPO_DIR}/web"
export NEXT_PUBLIC_APP_URL="https://${DOMAIN}"
npm ci
npm run build
cp -r .next/static .next/standalone/.next/static

echo ""
echo "==> Done! Ensure your process manager (systemd/pm2) runs with:"
echo "    PORT=${APP_PORT} HOSTNAME=127.0.0.1 NEXT_PUBLIC_APP_URL=https://${DOMAIN} INTERNAL_APP_URL=http://127.0.0.1:${APP_PORT} node .next/standalone/server.js"
echo ""
echo "==> Quick verification checks:"
echo "    curl -fsS https://${DOMAIN}/.well-known/accrua-x402.json"
echo "    curl -fsS https://${DOMAIN}/api/safeguards"
