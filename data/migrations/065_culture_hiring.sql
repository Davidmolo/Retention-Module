-- Culture / hiring survey (replaces standalone Nest + Mongo module)

CREATE TABLE IF NOT EXISTS culture_companies (
  id VARCHAR(32) NOT NULL PRIMARY KEY,
  slug VARCHAR(80) NOT NULL,
  name VARCHAR(255) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_culture_companies_slug (slug)
);

CREATE TABLE IF NOT EXISTS culture_positions (
  id VARCHAR(32) NOT NULL PRIMARY KEY,
  company_id VARCHAR(32) NOT NULL,
  slug VARCHAR(80) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'open',
  ideal_profile_json JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_culture_positions_company (company_id),
  UNIQUE KEY uq_culture_positions_company_slug (company_id, slug),
  CONSTRAINT fk_culture_positions_company
    FOREIGN KEY (company_id) REFERENCES culture_companies (id)
);

CREATE TABLE IF NOT EXISTS culture_invitations (
  id VARCHAR(32) NOT NULL PRIMARY KEY,
  company_id VARCHAR(32) NOT NULL,
  token CHAR(32) NOT NULL,
  category VARCHAR(24) NOT NULL DEFAULT 'applicant',
  language VARCHAR(8) NOT NULL DEFAULT 'en',
  email VARCHAR(255) NULL,
  position_id VARCHAR(32) NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending',
  message TEXT NULL,
  expires_at DATETIME(3) NOT NULL,
  created_by_user_id INT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_culture_invitations_token (token),
  KEY idx_culture_invitations_company (company_id),
  CONSTRAINT fk_culture_invitations_company
    FOREIGN KEY (company_id) REFERENCES culture_companies (id),
  CONSTRAINT fk_culture_invitations_position
    FOREIGN KEY (position_id) REFERENCES culture_positions (id)
    ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS culture_survey_sessions (
  id VARCHAR(32) NOT NULL PRIMARY KEY,
  company_id VARCHAR(32) NOT NULL,
  invitation_id VARCHAR(32) NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'started',
  language VARCHAR(8) NOT NULL DEFAULT 'en',
  first_name VARCHAR(120) NULL,
  last_name VARCHAR(120) NULL,
  email VARCHAR(255) NULL,
  job_title VARCHAR(255) NULL,
  position_ids_json JSON NOT NULL,
  resume_file_key VARCHAR(255) NULL,
  section1_word_ids_json JSON NULL,
  section2_word_ids_json JSON NULL,
  trait_scores_json JSON NULL,
  job_scores_json JSON NULL,
  pattern_key VARCHAR(48) NULL,
  pattern_label VARCHAR(120) NULL,
  avoidant TINYINT(1) NOT NULL DEFAULT 0,
  matches_json JSON NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_culture_sessions_company (company_id),
  KEY idx_culture_sessions_invitation (invitation_id),
  CONSTRAINT fk_culture_sessions_company
    FOREIGN KEY (company_id) REFERENCES culture_companies (id),
  CONSTRAINT fk_culture_sessions_invitation
    FOREIGN KEY (invitation_id) REFERENCES culture_invitations (id)
    ON DELETE SET NULL
);

INSERT INTO culture_companies (id, slug, name)
VALUES ('co_xxii_century', 'xxii-century', 'XXII Century, Inc.')
ON DUPLICATE KEY UPDATE name = VALUES(name);