-- Public survey logos are served from /api/culture/brand-logo/{slug} (persists uploads).

UPDATE culture_companies
SET logo_path = CONCAT('/api/culture/brand-logo/', slug)
WHERE slug IN ('azfs', 'ct-shop', 'xxii');