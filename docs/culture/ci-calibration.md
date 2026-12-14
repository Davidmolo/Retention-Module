# Culture Index scoring calibration

Official CI reports are the ground truth for trait scores, arrow position, pattern names, and energy utilization. Our survey engine must match those outputs before pattern names (Scholar vs Craftsman, etc.) can be trusted.

## Compare a completed session to an official PDF

1. Complete the word survey in XXII Admin (or use an imported session).
2. Obtain the same person’s **official Culture Index PDF** from CI portal or email.
3. Extract chart values with Trail of Bits’ open tool (OpenCV, no API key):
   - Repo: https://github.com/trailofbits/skills/tree/main/plugins/culture-index/skills/interpreting-culture-index/scripts
   - `uv run extract_pdf.py --verify path/to/official.pdf`
   - JSON includes `survey` / `job` with `[absolute, relative_to_arrow]` per trait, `eu`, `arrow`, and `archetype`.
4. Diff against the session in `/culture/surveys/{id}` (trait chart, job chart, pattern, EU).

Word→trait weights are **not** published in CI validity PDFs. Calibration pairs (PDF + exact checkbox list) are required to tune `lib/culture/scoring.ts`.

## Reading charts (for reviewers)

- **A, B, C, D**: interpret distance from the **red arrow** (population norm), not raw 0–10 vs another person.
- **L, I**: absolute on the 0–10 scale.
- **Energy utilization**: `(Job EU ÷ Survey EU) × 100`. Rough bands: 70–130% healthy, &lt;70% underused/frustration risk, &gt;130% strain/stress risk.

References: [Trail of Bits — Interpreting Culture Index](https://trailofbits.com/skills/interpreting-culture-index), [Pigment candidate guide](https://pigment.is/blogs/blogs/culture-index-personality-assessment).

## Pattern families (shorthand)

| Family | Shape (vs arrow) | Examples |
| --- | --- | --- |
| Visionary | High A, low D | Architect, Trailblazer |
| Research | Low B, high C/D | Scholar, Technical Expert |
| Organizer | Low A/B, high C/D | Craftsman, Specialist |
| Social | High B, low C | Persuader, Rainmaker |

Scholar vs Craftsman: both low B and high C/D; **Scholar is high A**, **Craftsman is low A**.