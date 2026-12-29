#!/usr/bin/env bash
# Requeue stalled WSA Grok summaries (V11 §2.8). Run every 5–10 minutes on prod.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
source "$SCRIPT_DIR/lib.sh"
with_lock "culture-narrative-recovery"
run_step "culture-narrative-recovery" culture:narrative-recovery
finish_pipeline "culture-narrative-recovery"