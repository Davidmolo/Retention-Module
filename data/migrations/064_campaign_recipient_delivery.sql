ALTER TABLE driver_comms_campaign_recipients
  ADD COLUMN provider_message_id VARCHAR(128) NULL,
  ADD COLUMN delivery_status VARCHAR(32) NULL,
  ADD KEY idx_campaign_recipient_msg (provider_message_id),
  ADD KEY idx_campaign_recipient_delivery (campaign_id, delivery_status);