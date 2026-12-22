-- Cached word-driven Traits / Job Behavior summaries (generated on submit).
ALTER TABLE culture_survey_sessions
  ADD COLUMN traits_summary_json JSON NULL,
  ADD COLUMN job_behavior_summary_json JSON NULL;