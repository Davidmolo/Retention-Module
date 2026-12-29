ALTER TABLE culture_survey_sessions
  ADD COLUMN narrative_status_started_at DATETIME NULL,
  ADD COLUMN narrative_stall_requeues TINYINT NOT NULL DEFAULT 0,
  ADD COLUMN narrative_rejected_json MEDIUMTEXT NULL;