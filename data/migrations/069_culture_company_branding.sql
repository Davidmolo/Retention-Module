-- Per-company branding for public culture surveys (AZFS, CT Shop, XXII).

ALTER TABLE culture_companies
  ADD COLUMN legal_name VARCHAR(255) NULL AFTER name,
  ADD COLUMN logo_path VARCHAR(255) NULL AFTER legal_name;

UPDATE culture_companies
SET
  slug = 'xxii',
  name = 'XXII Century, Inc.',
  legal_name = 'XXII Century Inc.',
  logo_path = '/logo.png'
WHERE slug = 'xxii-century' OR id = 'co_xxii_century';

INSERT INTO culture_companies (id, slug, name, legal_name, logo_path)
VALUES
  ('co_azfs', 'azfs', 'AZFS', 'AZFS LLC', '/culture/logos/azfs.png'),
  ('co_ct_shop', 'ct-shop', 'CT Shop', 'CT Shop', '/culture/logos/ct-shop.png')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  legal_name = VALUES(legal_name),
  logo_path = VALUES(logo_path);