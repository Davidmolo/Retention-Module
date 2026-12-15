-- Public hire pages load logos from /hire/logos (static); API reserved for optional overrides.

UPDATE culture_companies
SET logo_path = '/hire/logos/azfs.png'
WHERE slug = 'azfs';

UPDATE culture_companies
SET logo_path = '/hire/logos/ct-shop.png'
WHERE slug = 'ct-shop';

UPDATE culture_companies
SET logo_path = '/logo.png'
WHERE slug = 'xxii';