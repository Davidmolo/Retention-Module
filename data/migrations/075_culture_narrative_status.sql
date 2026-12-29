ALTER TABLE culture_survey_sessions
  ADD COLUMN narrative_status VARCHAR(16) NULL COMMENT 'pending generating ready failed',
  ADD COLUMN narrative_attempts INT NULL,
  ADD COLUMN narrative_error VARCHAR(64) NULL,
  ADD COLUMN narrative_duration_ms INT NULL,
  ADD COLUMN narrative_model VARCHAR(64) NULL;