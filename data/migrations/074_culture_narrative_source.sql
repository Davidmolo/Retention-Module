ALTER TABLE culture_survey_sessions
  ADD COLUMN narrative_source VARCHAR(16) NULL COMMENT 'grok or fallback',
  ADD COLUMN narrative_fallback_reason TEXT NULL;