#!/usr/bin/env bash
# Refresh campaign SMS received (GHL delivered) counts — every 15 minutes.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
source "$SCRIPT_DIR/lib.sh"

export JOB_LOG="$LOG_DIR/campaign-delivery.log"
with_lock "campaign-delivery"
run_step "campaign-delivery" retention:campaign-delivery
finish_pipeline "campaign-delivery"