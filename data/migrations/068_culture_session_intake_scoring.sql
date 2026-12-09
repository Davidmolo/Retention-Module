-- Public intake + CI-style scoring metadata on completed sessions

ALTER TABLE culture_survey_sessions
  ADD COLUMN birth_month TINYINT UNSIGNED NULL AFTER phone,
  ADD COLUMN birth_day TINYINT UNSIGNED NULL AFTER birth_month,
  ADD COLUMN job_pattern_key VARCHAR(48) NULL AFTER pattern_label,
  ADD COLUMN job_pattern_label VARCHAR(120) NULL AFTER job_pattern_key,
  ADD COLUMN trait_arrow DECIMAL(4, 2) NULL AFTER job_pattern_label,
  ADD COLUMN job_arrow DECIMAL(4, 2) NULL AFTER trait_arrow;