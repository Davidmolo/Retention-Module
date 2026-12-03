ALTER TABLE driver_comms_campaigns
  ADD COLUMN failed_count INT NOT NULL DEFAULT 0,
  ADD COLUMN skipped_count INT NOT NULL DEFAULT 0;
