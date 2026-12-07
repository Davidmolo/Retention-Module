# Archived: Nest + Mongo culture prototype

The standalone app under `modules/culture-survey/` was removed. All hiring/culture behavior lives in XXII Admin:

- `lib/culture/*`
- `app/api/culture/*`
- `/culture/*` portal
- `/hire/*` public surveys

Run: `pnpm db:migrate` and `pnpm dev`. Import positions: `pnpm culture:import`.