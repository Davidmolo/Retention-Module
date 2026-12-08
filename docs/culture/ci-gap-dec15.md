# CI replacement gap analysis (Dec 15 target)

Internal planning vs [Culture_Index_reconstruction.pdf](file:///C:/Users/123/Downloads/Culture_Index_reconstruction.pdf). **Not** a “done” sign-off until Shahmeer says complete.

## PDF → requirement (short)

| CI behavior | PDF confidence | XXII before this pass |
|-------------|----------------|----------------------|
| 2 sections, same 174 words, different column order | Documented | ~50 original words, same list both sections |
| Unit-count keyed scales A/B/C/D/L/I + EU volume | Norms documented; key inferred | Weighted sum demo scoring |
| z-score vs Survey vs Ideal norms per section | Documented | None |
| Dots 0–10, arrow = avg(A,B,C,D dots) | High (graphs) | Line chart only, no arrow |
| Pattern = nearest centred prototype (+ Chameleon, Avoidant) | Inferred, 9/10 graphs | Blended centroid on 0–10 guesses |
| Match % vs position benchmark | Formula unknown | Axis distance vs ideal |
| Intake: name, email, phone, birth mo/day, job title | Documented | Name/email; phone on import only |
| Report PDF: dual graphs, EU count, match list | Partially documented | Text-only PDF |
| Imported CI rows | N/A | Export import ✓ |

## Dec 15 workstreams (priority)

1. **Scoring engine** — `ciEngine.ts` + `ci-inventory.json` + norms + arrow/classifier (**wired** when inventory present).
2. **Survey UI** — column-down 9-column grids, CI section titles/directions (**wired**).
3. **Intake** — birth month/day + phone on public start; job title if missing.
4. **Admin detail** — trait + job graphs with arrow/EU display; job pattern label.
5. **Match %** — distance on A–D dots (trait/job blend) vs position ideal.
6. **PDF** — closer layout (dots, arrow, EU, matches).
7. **Already shipped** — portal parity, import, org position links, deploy import hook.

## Cannot promise by Dec 15 without extra data

- Bit-identical scores vs live CI (proprietary item key and dot lookup table).
- CI narrative paragraphs (copyright); keep short original copy.

## Calibration after launch (optional)

30–60 voluntary pairs: ticked words screenshot + official CI PDF → tighten key and dot table.