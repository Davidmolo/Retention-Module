-- Culture Index export sync: org charts, portal users, external IDs

ALTER TABLE culture_positions
  ADD COLUMN external_id VARCHAR(32) NULL,
  ADD KEY idx_culture_positions_external (company_id, external_id);

ALTER TABLE culture_survey_sessions
  ADD COLUMN external_id VARCHAR(32) NULL,
  ADD COLUMN import_source VARCHAR(24) NULL,
  ADD COLUMN phone VARCHAR(40) NULL,
  ADD COLUMN employee_status VARCHAR(80) NULL,
  ADD COLUMN notes TEXT NULL,
  ADD UNIQUE KEY uq_culture_sessions_company_external (company_id, external_id);

ALTER TABLE culture_invitations
  ADD COLUMN external_id VARCHAR(32) NULL,
  ADD KEY idx_culture_invitations_external (company_id, external_id);

CREATE TABLE IF NOT EXISTS culture_org_charts (
  id VARCHAR(32) NOT NULL PRIMARY KEY,
  company_id VARCHAR(32) NOT NULL,
  external_id VARCHAR(32) NULL,
  name VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  assigned_to VARCHAR(255) NULL,
  created_by VARCHAR(255) NULL,
  source_created_at DATETIME(3) NULL,
  source_modified_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_culture_org_charts_company (company_id),
  UNIQUE KEY uq_culture_org_charts_external (company_id, external_id),
  CONSTRAINT fk_culture_org_charts_company
    FOREIGN KEY (company_id) REFERENCES culture_companies (id)
);

CREATE TABLE IF NOT EXISTS culture_portal_users (
  id VARCHAR(32) NOT NULL PRIMARY KEY,
  company_id VARCHAR(32) NOT NULL,
  external_id VARCHAR(32) NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  city VARCHAR(120) NULL,
  access_level VARCHAR(64) NULL,
  is_admin TINYINT(1) NOT NULL DEFAULT 0,
  is_cfilter TINYINT(1) NOT NULL DEFAULT 0,
  source_created_at DATETIME(3) NULL,
  source_modified_at DATETIME(3) NULL,
  last_login_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_culture_portal_users_company (company_id),
  UNIQUE KEY uq_culture_portal_users_external (company_id, external_id),
  UNIQUE KEY uq_culture_portal_users_email (company_id, email),
  CONSTRAINT fk_culture_portal_users_company
    FOREIGN KEY (company_id) REFERENCES culture_companies (id)
);