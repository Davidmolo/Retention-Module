# Culture / hiring (XXII Admin native module)

Same pattern as **Retention** and **Detention**: MySQL tables, `lib/culture/*`, `app/api/culture/*`, portal UI under `/culture/*`.

Public applicant flows:

- Invite link: `/hire/s/:token`
- Apply: `/hire/apply/xxii-century` or `/hire/apply/xxii-century/:position-slug`

Word bank: `data/culture/word-bank.json` (override with `CULTURE_WORD_BANK_PATH`).

Company row (slug `xxii-century`) is created in migration `065_culture_hiring.sql`.

## Run locally

One app — same as XXII Admin:

```bash
pnpm db:migrate
pnpm dev
```

Sign in to XXII Admin → **Culture / Hiring** → Positions / Invitations / Surveys.

For client testing with charts and sample surveys:

```bash
pnpm culture:seed-demo
```

See `docs/culture/client-uat.md`.

Uses your existing XXII Admin login and module permissions (`culture-survey`). No MongoDB or port 3010/4010.

Public hire URLs (overview copy, invitations, position links) use **`NEXT_PUBLIC_APP_URL`**. Production default is `https://v2.goxxii.com` when unset at build time. Set in `.env.production` before deploy so links are never `localhost`.

## Import positions (metadata only)

```bash
cp data/culture/import/positions.csv.example data/culture/import/positions.csv
pnpm culture:import
```

Full Culture Index export (positions, surveys, invitations, org charts, users, optional `org_chart_positions_*`):

```bash
pnpm culture:import -- "C:\path\to\culture data"
```

### Production (EC2 deploy)

After `db:migrate`, `deploy/remote-deploy.sh` can run import when:

- `CULTURE_IMPORT_DIR` points at the CI export folder on the server, and either it is the first deploy (`~/culture-ci-import.done` missing), `CULTURE_IMPORT_ON_DEPLOY=1`, or `CULTURE_IMPORT_FORCE=1`; or
- `data/culture/import` contains `surveys_*.csv` and the one-time marker is not set.

Set in server `.env.production` before deploy, e.g. `CULTURE_IMPORT_DIR=/var/www/culture-index-export`.

## New surveys (CI-style pattern names)

XXII completions use nearest-centroid assignment against `data/culture/ci-pattern-centroids.json` (Craftsman, Specialist, etc.), with separate trait and job word lists from `data/culture/word-bank.json`. Imported CI rows keep their export pattern and report URL.

## PDF report

Portal → survey detail → **Download PDF**, or `GET /api/culture/surveys/{id}/report.pdf` (authenticated).

## Legacy

The Nest + Mongo prototype was removed. See `docs/culture/legacy-nest-archived.md`.