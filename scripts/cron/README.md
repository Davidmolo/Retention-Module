# Cron pipelines (Gross Profit + Retention)
#
# Files
#   scripts/cron/lib.sh              shared lock + logging
#   scripts/cron/daily-tms.sh        OpenRoad / TMS syncs
#   scripts/cron/weekly-gp.sh        Tuesday report
#   scripts/cron/daily-retention.sh  occasions + surveys + reminders
#   scripts/cron/fuel.sh             SFTP fuel
#   crontab                          supercronic schedule
#
# Guarantees
# - flock: overlapping pipeline runs are skipped (exit 0), never double-run
# - MySQL job lock (gp_outbound_messaging_job_v1): one outbound cron at a time
#   — retention occasions / surveys / reminders, detention:reminders, fleet campaigns.
#   Overlapping cron exits 0 (skip). Set GP_OUTBOUND_JOB_LOCK=false only for local debug.
# - MySQL send slot (gp_outbound_send_slot_v1): one live SMS or email at a time; others
#   wait in queue (GP_OUTBOUND_SEND_WAIT_SEC, default 300). GP_OUTBOUND_SEND_SLOT=false
#   disables the slot (not for production).
# - Do not add standalone crontab lines for retention:occasions / detention:reminders
#   outside the pipelines in crontab (duplicates driver/David emails).
# - cron_send_claims table (migration 073): each digest / cadence bucket sends once
#   even if cron fires twice; run pnpm db:migrate after deploy.
# - ordered steps inside each pipeline
# - soft-fail: one bad OpenRoad endpoint continues the rest
# - weekly generate:report is critical (pipeline fails if it fails)
# - logs: /app/logs/<pipeline>.log
#
# Schedule (container TZ America/New_York)
# | When            | Pipeline         |
# |-----------------|------------------|
# | */30            | fuel             |
# | Daily 03:00     | daily-tms        |
# | Tue 05:00       | weekly-gp        |
# | Daily 08:00     | daily-retention  |  (re-syncs OpenRoad drivers, then SMS) |
# | */5             | campaign-delivery|  due scheduled campaigns + delivery counts |
#
# Manual
#   bash scripts/cron/daily-tms.sh
#   pnpm cron:daily-retention
