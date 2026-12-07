# Culture / hiring — handoff

**Canonical:** XXII Admin native module (`lib/culture`, `/culture`, `/hire`).

**Deprecated:** Nest + Mongo under `modules/culture-survey/` (removed; see `docs/culture/legacy-nest-archived.md`).

## Run locally

```bash
pnpm db:migrate
pnpm dev
```

Sign in → **Culture / Hiring**. Module permission: `culture-survey`.

## Import positions (Culture Index CSV metadata)

```bash
cp data/culture/import/positions.csv.example data/culture/import/positions.csv
pnpm culture:import
```

## Public URLs

- Applicant apply: `/hire/apply/xxii-century` (+ optional position slug)
- General survey: `/hire/survey/xxii-century`
- Invite token: `/hire/s/:token`

Full parity notes: `docs/culture/parity-checklist.md`.