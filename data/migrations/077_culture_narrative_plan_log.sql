ALTER TABLE culture_survey_sessions
  ADD COLUMN narrative_plan_json MEDIUMTEXT NULL COMMENT 'Last paragraph plan sent to Grok',
  ADD COLUMN narrative_attempts_json MEDIUMTEXT NULL COMMENT 'Per-attempt validator errors and rejected JSON';