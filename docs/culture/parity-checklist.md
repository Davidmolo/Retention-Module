# Culture / hiring — CI parity checklist (XXII Admin native module)

Status key: **Done** | **Partial** | **Planned** | **Phase 2**

| Feature | CI | XXII | Status |
|---------|----|------|--------|
| MySQL + `lib/culture` + `/api/culture` | — | Yes | **Done** |
| XXII login + `culture-survey` module | — | Yes | **Done** |
| Sidebar: expandable Culture / Hiring | Nav rail | Yes | **Done** |
| **Overview / Home** | Pie + open positions | `/culture` | **Done** |
| Surveys list + mini charts | Card view | `/culture/surveys` | **Done** |
| Survey detail + trait/job charts + info grid | Yes | `/culture/surveys/[id]` | **Done** (arrow, EU, job pattern; CI import keeps report link) |
| Resume download / CI documents | Yes | Survey + position applicants | **Done** (upload + CI report URL + documents flag) |
| Survey PDF | Yes | `GET /api/culture/surveys/[id]/report.pdf` | **Done** (bar profiles, arrow, EU, matches) |
| Positions list + manage | Yes | `/culture/positions` | **Done** |
| Position edit + ideal A–L/I + EU | Yes | `/culture/positions/[id]` edit | **Done** |
| Position detail + applicants by match % | Yes | `/culture/positions/[id]` | **Done** |
| Invitations + email + categories | Yes | `/culture/invitations` | **Done** |
| Invitation detail + survey link | Yes | `/culture/invitations/[id]` | **Done** |
| Send Invite in header | Yes | Culture layout | **Done** |
| Public invite survey | `/s/...` | `/hire/s/:token` | **Done** |
| Public applicant apply | C-Filter link | `/hire/apply/...` | **Done** |
| Public general survey | Yes | `/hire/survey/:companySlug` | **Done** |
| Resume upload (apply / applicant invite) | Yes | POST resume APIs | **Done** |
| Word bank JSON | Proprietary | `data/culture/word-bank.json` | **Partial** (traits + job sections; CI centroid labels for new completions) |
| CI position CSV import | Export | `pnpm culture:import` | **Done** (metadata) |
| Legacy Nest app | — | Archived | **Done** |
| Search / sort / export / labels | Yes | — | **Phase 2** |
| Org Charts | Yes | List + admin position links + import | **Partial** (PATCH `/api/culture/org-charts/[id]/positions`; no CI tree editor) |
| Users (portal) | Yes | XXII Settings | **Phase 2** |

Update this table as features ship. Do not store CI credentials or proprietary exports in git.