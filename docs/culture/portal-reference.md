# Culture Index portal reference (workflow only)

Captured from **portal.cultureindex.com** (XXII Century account, Dec 2026) for **parity planning**.
We implement the same **workflows and layout ideas** in XXII Admin with **original** words, pattern names, scoring, and report copy (see workspace rules — do not copy CI proprietary content).

## Global chrome

| Element | Culture Index behavior | XXII target |
|---------|------------------------|-------------|
| Nav order | Home → Surveys → Positions → Invitations → Org Charts → Users | Overview → Surveys → Positions → Invitations (v1); Org/Users phase 2 |
| Header | Company name, **Send Invite**, search, user menu | Sidebar + optional header actions on Overview |
| Public links | General + Applicant (C-Filter) URLs with copy | `/hire/apply/xxii-century` + per-position slug |

## Home (Overview)

| Widget | CI content | XXII implementation |
|--------|------------|------------------------|
| My Surveys | Pie chart: share of completions by **pattern** (+ filters) | `GET /api/culture/overview` → pattern distribution (our `pattern_label`) |
| Quick links | General / Applicant survey entry, help | Links to create invite, public apply URL |
| Open positions | Cards: title, **mini trait chart**, pattern name, applicant count, status, assigned | Recent open positions + `IdealTraitSparkline` + link to detail |

## Surveys

- Card / list toggle, search, sort by date
- Each card: name, email, id, **pattern badge**, **trait line chart** (A–D, EU, L, I axes), survey type, date, employee status
- Row actions: details, report, share, invite (phase 2)

## Positions

- List + detail: ideal profile chart, EU band, description
- **Applicants** tab: match %, pattern, date, resume, notes (phase 2 fields)

## Invitations

- Outbound invites: email, category, status, link
- Send invite modal: category, language, position, email, message, confidential flag

## Survey taker (public)

- Legal disclaimer, registration fields, two word sections, applicant position pick + resume
- Routes: `/hire/s/:token`, `/hire/apply/:companySlug[/:positionSlug]`

## Not in v1 (documented for later)

- Org Charts, Users admin, C-Job questionnaire, 30 languages, labels/bulk manage, full report narrative templates, card/list export suite

Full product notes: `modules/culture-survey/docs/product-spec.md` (legacy path; migrate summaries here over time).