#!/usr/bin/env bash
# Send scheduled campaigns that are due, then refresh GHL received counts.
# Every 5 minutes. The 8:00 AM retention job is too early for a 9:00 AM send.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
source "$SCRIPT_DIR/lib.sh"

export JOB_LOG="$LOG_DIR/campaign-delivery.log"
with_lock "campaign-delivery"
run_step "campaign-send-due" campaigns:send-due
run_step "campaign-delivery" retention:campaign-delivery
finish_pipeline "campaign-delivery"
