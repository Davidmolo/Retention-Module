# Culture / hiring module (XXII Admin)

Native module: `lib/culture`, `app/api/culture`, UI under `/culture` and public `/hire/*`.

## Reference docs (from Culture Index portal — workflows only)

- [portal-reference.md](./portal-reference.md) — what CI Home/Surveys/Positions do
- [parity-checklist.md](./parity-checklist.md) — feature status vs CI

## Legal

We **do not** copy Culture Index survey words, scoring, report narrative, or trademarked pattern names. HR owns `data/culture/word-bank.json`. Import CI **position metadata** with `pnpm culture:import` (see `data/culture/import/positions.csv.example`), not CI survey exports.

## Legacy

Nest + Mongo prototype removed — [legacy-nest-archived.md](./legacy-nest-archived.md).