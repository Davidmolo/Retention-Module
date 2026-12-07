-- CI survey metadata + org chart member linkage

ALTER TABLE culture_survey_sessions
  ADD COLUMN ci_report_url VARCHAR(512) NULL,
  ADD COLUMN documents_received TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN assigned_to_ci VARCHAR(255) NULL;

CREATE TABLE IF NOT EXISTS culture_org_chart_positions (
  org_chart_id VARCHAR(32) NOT NULL,
  position_id VARCHAR(32) NOT NULL,
  PRIMARY KEY (org_chart_id, position_id),
  KEY idx_culture_ocp_position (position_id),
  CONSTRAINT fk_culture_ocp_chart
    FOREIGN KEY (org_chart_id) REFERENCES culture_org_charts (id)
    ON DELETE CASCADE,
  CONSTRAINT fk_culture_ocp_position
    FOREIGN KEY (position_id) REFERENCES culture_positions (id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS culture_org_chart_members (
  org_chart_id VARCHAR(32) NOT NULL,
  survey_session_id VARCHAR(32) NOT NULL,
  PRIMARY KEY (org_chart_id, survey_session_id),
  KEY idx_culture_ocm_session (survey_session_id),
  CONSTRAINT fk_culture_ocm_chart
    FOREIGN KEY (org_chart_id) REFERENCES culture_org_charts (id)
    ON DELETE CASCADE,
  CONSTRAINT fk_culture_ocm_session
    FOREIGN KEY (survey_session_id) REFERENCES culture_survey_sessions (id)
    ON DELETE CASCADE
);