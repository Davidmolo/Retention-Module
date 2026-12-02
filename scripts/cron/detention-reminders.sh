#!/usr/bin/env bash
# Daily Detention emails: T-2 digests, follow-ups, Mon/Wed weeklies, monthly fines.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
source "$SCRIPT_DIR/lib.sh"

with_lock "detention-reminders"
run_step "detention-reminders" detention:reminders
finish_pipeline "detention-reminders"
