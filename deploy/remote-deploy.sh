#!/usr/bin/env bash
# Build + reload Retention Module on the EC2 host (PM2).
# Safe alongside fuel-optimizer / fuel-staging / trailhead.
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

if [[ -x deploy/sync-xai-env.sh ]] && [[ -n "${XAI_API_KEY:-}" ]]; then
  bash deploy/sync-xai-env.sh
fi

echo "==> Deploying Retention Module from $APP_DIR"

if [[ ! -f .env.production && ! -f .env ]]; then
  echo "Missing .env.production (or .env) on the server. Copy from .env.example and fill production values." >&2
  exit 1
fi

# Next.js + migrate scripts load .env.production / .env themselves — do not bash-source secrets.
if [[ -f .env.production && ! -f .env ]]; then
  ln -sfn .env.production .env
fi

export NODE_ENV=production

echo "==> Enabling pnpm via corepack"
if ! command -v pnpm >/dev/null 2>&1; then
  if sudo -n true 2>/dev/null; then
    sudo corepack enable
  else
    corepack enable 2>/dev/null || true
  fi
  corepack prepare pnpm@10.24.0 --activate
fi
pnpm -v

echo "==> Installing dependencies"
pnpm install --frozen-lockfile

echo "==> Running migrations"
if [[ "${SKIP_MIGRATE:-}" == "1" ]]; then
  echo "SKIP_MIGRATE=1 — skipping db:migrate"
elif ! grep -qE '^DATABASE_URL=.+' .env.production 2>/dev/null && ! grep -qE '^DATABASE_URL=.+' .env 2>/dev/null; then
  echo "WARNING: DATABASE_URL not set in .env.production — skipping migrate (app will start anyway)"
else
  pnpm run db:migrate
fi

CULTURE_RESCORE_MARKER="$HOME/culture-narrative-rescore-2026-12.done"
if [[ ! -f "$CULTURE_RESCORE_MARKER" ]]; then
  if grep -qE '^DATABASE_URL=.+' .env.production 2>/dev/null || grep -qE '^DATABASE_URL=.+' .env 2>/dev/null; then
    echo "==> Rescoring completed culture surveys (centile + narratives)"
    pnpm culture:rescore-surveys || echo "WARNING: culture:rescore-surveys failed (check logs)"
    touch "$CULTURE_RESCORE_MARKER"
  fi
fi

CULTURE_CDF_RESCORE_MARKER="$HOME/culture-cdf-round3-2026-12.done"
if [[ ! -f "$CULTURE_CDF_RESCORE_MARKER" ]]; then
  if grep -qE '^DATABASE_URL=.+' .env.production 2>/dev/null || grep -qE '^DATABASE_URL=.+' .env 2>/dev/null; then
    echo "==> Rescoring completed surveys (Round 3 normal-CDF dots + narratives)"
    pnpm culture:rescore-surveys || echo "WARNING: culture:rescore-surveys failed (check logs)"
    touch "$CULTURE_CDF_RESCORE_MARKER"
  fi
fi

CULTURE_R4_RESCORE_MARKER="$HOME/culture-round4-2026-12.done"
if [[ ! -f "$CULTURE_R4_RESCORE_MARKER" ]]; then
  if grep -qE '^DATABASE_URL=.+' .env.production 2>/dev/null || grep -qE '^DATABASE_URL=.+' .env 2>/dev/null; then
    echo "==> Rescoring completed surveys (Round 4 patterns + narratives)"
    pnpm culture:rescore-surveys || echo "WARNING: culture:rescore-surveys failed (check logs)"
    touch "$CULTURE_R4_RESCORE_MARKER"
  fi
fi

CULTURE_R5_RESCORE_MARKER="$HOME/culture-round5-2026-12.done"
if [[ ! -f "$CULTURE_R5_RESCORE_MARKER" ]]; then
  if grep -qE '^DATABASE_URL=.+' .env.production 2>/dev/null || grep -qE '^DATABASE_URL=.+' .env 2>/dev/null; then
    echo "==> Rescoring completed surveys (Round 5 narrative wording)"
    pnpm culture:rescore-surveys || echo "WARNING: culture:rescore-surveys failed (check logs)"
    touch "$CULTURE_R5_RESCORE_MARKER"
  fi
fi

CULTURE_LLM_RESCORE_MARKER="$HOME/culture-llm-grok-2026-12.done"
if [[ ! -f "$CULTURE_LLM_RESCORE_MARKER" ]]; then
  if grep -qE '^XAI_API_KEY=.+' .env.production 2>/dev/null && \
     grep -qE '^DATABASE_URL=.+' .env.production 2>/dev/null; then
    echo "==> Rescoring native surveys with Grok LLM narratives (one-time)"
    pnpm culture:rescore-surveys || echo "WARNING: culture:rescore-surveys failed (check logs)"
    touch "$CULTURE_LLM_RESCORE_MARKER"
  else
    echo "WSA Grok rescore skipped (need XAI_API_KEY + DATABASE_URL in .env.production)"
  fi
fi

CULTURE_V11_RESCORE_MARKER="$HOME/culture-grok-v11-2026-12.done"
if [[ ! -f "$CULTURE_V11_RESCORE_MARKER" ]]; then
  if grep -qE '^XAI_API_KEY=.+' .env.production 2>/dev/null && \
     grep -qE '^DATABASE_URL=.+' .env.production 2>/dev/null; then
    echo "==> Rescoring native surveys with Grok V11 (queue, narrative source fields)"
    pnpm culture:rescore-surveys || echo "WARNING: culture:rescore-surveys failed (check logs)"
    touch "$CULTURE_V11_RESCORE_MARKER"
  else
    echo "WSA Grok V11 rescore skipped (need XAI_API_KEY + DATABASE_URL in .env.production)"
  fi
fi

CULTURE_IMPORT_MARKER="$HOME/culture-ci-import.done"
if [[ -n "${CULTURE_IMPORT_DIR:-}" && -d "$CULTURE_IMPORT_DIR" ]]; then
  if [[ "${CULTURE_IMPORT_ON_DEPLOY:-}" == "1" || "${CULTURE_IMPORT_FORCE:-}" == "1" || ! -f "$CULTURE_IMPORT_MARKER" ]]; then
    echo "==> Culture Index import from $CULTURE_IMPORT_DIR"
    pnpm culture:import -- "$CULTURE_IMPORT_DIR"
    touch "$CULTURE_IMPORT_MARKER"
  else
    echo "Culture import skipped (set CULTURE_IMPORT_ON_DEPLOY=1 or CULTURE_IMPORT_FORCE=1 to re-run)"
  fi
elif [[ -d "$APP_DIR/data/culture/import" ]] && find "$APP_DIR/data/culture/import" -maxdepth 1 -name 'surveys_*.csv' -print -quit 2>/dev/null | grep -q .; then
  if [[ ! -f "$CULTURE_IMPORT_MARKER" ]]; then
    echo "==> Culture Index import from bundled data/culture/import CSVs"
    pnpm culture:import -- "$APP_DIR/data/culture/import"
    touch "$CULTURE_IMPORT_MARKER"
  fi
fi

# One-time merge of detention rows that share a load # and shipment #.
# Marker lives outside the rsync tree so later deploys do not run it again.
DEDUPE_MARKER="$HOME/retention-dedupe-same-load.done"
if [[ ! -f "$DEDUPE_MARKER" ]]; then
  echo "==> Merging duplicate detention rows (same load + shipment)"
  pnpm detention:dedupe-same-load
  touch "$DEDUPE_MARKER"
fi

echo "==> Running WSA validator unit tests"
pnpm culture:validator-tests

echo "==> Building Next.js app"
pnpm run build

echo "==> Reloading PM2 (retention-module-web only)"
pm2 startOrReload ecosystem.config.cjs --update-env
pm2 save

if sudo -n true 2>/dev/null; then
  echo "==> Refreshing nginx site retention (leaves other sites untouched)"
  sudo cp "$APP_DIR/deploy/nginx-retention.conf" /etc/nginx/sites-available/retention
  sudo ln -sf /etc/nginx/sites-available/retention /etc/nginx/sites-enabled/retention
  sudo nginx -t
  sudo systemctl reload nginx
else
  echo "Skipping nginx refresh (no passwordless sudo). Run deploy/first-setup.sh once if needed."
fi

wait_http() {
  local url="$1"
  local name="$2"
  local attempts="${3:-45}"
  local i=1

  while (( i <= attempts )); do
    if curl -fsS --max-time 5 "$url" >/tmp/retention-health.out; then
      echo "$name is up"
      head -c 200 /tmp/retention-health.out || true
      echo
      return 0
    fi
    echo "Waiting for $name ($i/$attempts)..."
    sleep 2
    i=$((i + 1))
  done

  echo "$name did not become ready at $url" >&2
  pm2 list >&2 || true
  pm2 logs retention-module-web --lines 80 --nostream >&2 || true
  return 1
}

echo "==> Health check"
wait_http "http://127.0.0.1:3000/login" "retention-module-web" 45

echo "==> Ensuring due campaigns send every 5 minutes"
mkdir -p "$APP_DIR/logs"
PNPM_BIN="$(command -v pnpm)"
CRON_LINE="*/5 * * * * cd $APP_DIR && $PNPM_BIN campaigns:send-due >> $APP_DIR/logs/campaign-send-due.log 2>&1"
( crontab -l 2>/dev/null | grep -v "campaigns:send-due" || true; echo "$CRON_LINE" ) | crontab -

echo "==> Deploy complete"
pm2 list | grep -E 'retention-module|name' || pm2 list
