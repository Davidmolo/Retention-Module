# Culture / hiring — client UAT checklist

## Setup (once)

```bash
# Ensure .env.local has DATABASE_URL (see .env.example) and MySQL is running.
pnpm db:migrate
pnpm culture:seed-demo
pnpm dev
```

If `culture:seed-demo` fails with `ECONNREFUSED`, start your local MySQL (Docker or service) — the app and seed scripts use **`DATABASE_URL`**, not separate `MYSQL_*` vars.

Sign in to XXII Admin with a user that has **Culture / Hiring** enabled (Settings → permissions).

## Portal (`/culture`)

| Step | What to verify |
|------|----------------|
| Overview | KPIs; **pie** (survey patterns) and **bar** (applicants per role) charts; ideal trait sparklines on open positions |
| Positions | Add position; **Manage** → edit title, ideal A–L/I/EU, save |
| Invitations | Applicant vs General toggle; create link; copy URL; optional email if SMTP configured |
| Send invite | Header button → Invitations |
| Surveys | Card grid with trait mini-charts; open detail → trait/job charts; **Download PDF** |

## Public (no login)

| URL | Flow |
|-----|------|
| `/hire/apply/xxii-century` | Applicant apply; optional résumé; word survey |
| `/hire/apply/xxii-century/{position-slug}` | Apply to one role |
| `/hire/survey/xxii-century` | General survey (no résumé) |
| `/hire/s/{token}` | Invitation from Invitations list |

## Optional

```bash
pnpm culture:import   # positions from data/culture/import/positions.csv
```

Demo seed is safe to re-run (skips duplicate emails).