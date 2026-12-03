CREATE TABLE IF NOT EXISTS driver_comms_campaign_links (
  id VARCHAR(32) PRIMARY KEY,
  campaign_id VARCHAR(32) NOT NULL,
  original_url TEXT NOT NULL,
  token VARCHAR(24) NOT NULL,
  click_count INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_campaign_link_token (token),
  KEY idx_campaign_link_campaign (campaign_id)
);