#!/usr/bin/env bash
# Merge XAI_* into .env.production when deploy passes secrets (WSA Grok summaries).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$ROOT/.env.production"
[[ -f "$ENV_FILE" ]] || touch "$ENV_FILE"

if [[ -z "${XAI_API_KEY:-}" ]]; then
  echo "XAI_API_KEY not in deploy secrets — skip sync (set in GitHub Actions or .env.production manually)."
  exit 0
fi

tmp="$(mktemp)"
grep -vE '^(XAI_API_KEY|XAI_MODEL)=' "$ENV_FILE" >"$tmp" || true
printf 'XAI_API_KEY=%s\n' "$XAI_API_KEY" >>"$tmp"
printf 'XAI_MODEL=%s\n' "${XAI_MODEL:-grok-4.3}" >>"$tmp"
mv "$tmp" "$ENV_FILE"
chmod 600 "$ENV_FILE"
echo "Synced XAI_API_KEY + XAI_MODEL into .env.production (WSA LLM)."