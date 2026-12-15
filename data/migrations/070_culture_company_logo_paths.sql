-- Survey logos must live under /hire/* (public proxy), not /culture/* (admin auth).

UPDATE culture_companies
SET logo_path = '/hire/logos/azfs.png'
WHERE slug = 'azfs' OR id = 'co_azfs';

UPDATE culture_companies
SET logo_path = '/hire/logos/ct-shop.png'
WHERE slug = 'ct-shop' OR id = 'co_ct_shop';

UPDATE culture_companies
SET logo_path = REPLACE(logo_path, '/culture/logos/', '/hire/logos/')
WHERE logo_path LIKE '/culture/logos/%';