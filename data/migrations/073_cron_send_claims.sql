-- One successful outbound cron send per claim_key (digest day, occasion key lives elsewhere).
CREATE TABLE IF NOT EXISTS cron_send_claims (
  claim_key VARCHAR(191) PRIMARY KEY,
  claimed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_cron_send_claims_at (claimed_at)
);