# CI scoring parity — how we close the gap (David sign-off)

**Goal:** For the same word selections, XXII native survey produces the **same trait/job dots (0–10), EU, and pattern label** as Culture Index within agreed tolerance — not “close enough” by eye.

**Current state:** Engine is a **reconstruction** (`ci-inventory.json` word→scale map, `ci-norms.json`, `ci-pattern-prototypes.json`, `lib/culture/ciEngine.ts`). Portal/UI parity is largely done; **numeric parity is not signed off**.

---

## What “done” means (acceptance)

| Metric | Target |
|--------|--------|
| Pattern label match | ≥ **95%** on calibration set (e.g. 30+ surveys) |
| Per-axis dot (A,B,C,D,L,I) | **Exact** match preferred; else ≤ **1** dot off per axis vs CI PDF |
| EU (traits / job) | **Exact** match vs CI report header |
| Avoidant | Same classification as CI when EU is borderline |

Deliverable for David: short report with pass rate, worst outliers, and residual errors after calibration.

---

## Why Scholar vs Craftsman happens today (Mantas example)

1. **Word→scale map** — `scripts/build-ci-inventory.mjs` infers A/B/C/D/L/I from public appendix-style lists; wrong axis on even **one** picked word shifts deltas and nearest prototype.
2. **Selection count** — CI PDF showed **EU = 11 / 14**; fewer picks on XXII changes raw counts, dots, and pattern. Duplicate cells (e.g. two “Strict”) must match CI tick-for-tick.
3. **Pattern assignment** — We nearest-match **centred A–D deltas** to `ci-pattern-prototypes.json` (reconstruction PDF). Small dot errors flip Scholar ↔ Craftsman.
4. **Avoidant rule** — We use `euRaw <= 10` (count of selected slots). CI at EU = 11 is not Avoidant; borderline cases must be validated from CI PDFs, not guessed.

---

## Phase 1 — Build a gold calibration set (HR + Mantas, ~1 week)

**Input per case (one JSON file per survey, store outside git or in private folder):**

```json
{
  "id": "ci-23655097",
  "source": "culture_index_pdf",
  "section1SlotIds": ["s1-0", "s1-21"],
  "section2SlotIds": ["s2-0"],
  "expected": {
    "traitPattern": "Scholar",
    "jobPattern": "Scholar",
    "traitDots": { "A": 0, "B": 0, "C": 0, "D": 0, "L": 0, "I": 0 },
    "jobDots": { "A": 0, "B": 0, "C": 0, "D": 0, "L": 0, "I": 0 },
    "traitEu": 11,
    "jobEu": 14
  }
}
```

**How to populate (pick at least one):**

| Source | What you get |
|--------|----------------|
| **Official CI PDF** per completed survey | Pattern name, EU, dot charts (manual or semi-auto transcribe) |
| **Same picks on XXII** | Log `section1SlotIds` / `section2SlotIds` from browser devtools or a copy-paste export (see `pnpm culture:parity-score`) |
| **Colleague who matched CI without portal** | Ask for their **word→scale table** and any EU/pattern rules — fastest if legitimate |
| **Culture Index CSV export** | Today imports **pattern label only**, not words or dots — still useful to cross-check labels |

**Minimum sample:** **30** diverse patterns (not all diagonal demos). Include borderline EU (9–12) and duplicate-word ticks.

Store files in: `data/culture/calibration/` (gitignored) or shared Drive.

---

## Phase 2 — Measure error automatically (engineering)

```bash
pnpm culture:parity-score -- data/culture/calibration/ci-23655097.json
pnpm culture:parity-score -- --dir data/culture/calibration
```

Script runs `scoreCiSession()` on slot IDs and diffs vs `expected`. Output: pattern match Y/N, per-axis dot delta, EU delta.

**Gate:** No tuning until ≥10 gold cases exist (otherwise we overfit one Scholar/Craftsman pair).

---

## Phase 3 — Calibrate in order (engineering)

Do **not** jump to ML; fix the biggest error source first.

### 3a. EU and Avoidant

- Confirm CI report EU = **number of checked boxes** (including duplicate slots).
- Fit avoidant threshold from gold set (is it ≤10, &lt;11, or job-specific?).
- If CI uses separate trait vs job EU only for display, mirror that in `ciEngine.ts`.

### 3b. Word→scale key

- For each gold case: compute our raw axis counts from current map; invert CI dots to implied raw (`raw ≈ mean + ((dot - 5) / 2) * sd` using `ci-norms.json`).
- Words that disagree across cases → flagged for manual axis fix in `build-ci-inventory.mjs` `SCALE` table.
- Optional: **constraint solver** — assign each word one axis to minimize sum of squared raw errors across all gold cases (only where ambiguous words appear).

### 3c. Norms

- Keep public N=493 means/SDs unless gold set systematically biases (re-fit SD only if justified).

### 3d. Pattern prototypes / Chameleon

- After dots match: if pattern still wrong, adjust `chameleonMaxAbsDelta` or individual prototype deltas in `ci-pattern-prototypes.json` using misclassified gold cases only.

### 3e. Regression lock

- Check `pnpm culture:parity-score -- --dir …` after each change; commit updated JSON + short changelog in this doc.

---

## Phase 4 — Production guardrails

- CI in GitHub Actions: parity suite runs on PRs when `data/culture/calibration/*.json` present (or nightly with secrets path).
- Do **not** mark parity-checklist “scoring done” until Phase 3 metrics hit acceptance.
- Legal: do not commit proprietary CI exports; calibration JSON built from PDFs is internal QA.

---

## Immediate next steps (this week)

1. **Mantas / David:** For survey `23655097`, record **exact slot IDs** used on XXII and transcribe **dots + EU** from CI PDF into one calibration JSON.
2. **Run** `pnpm culture:parity-score` on that file; share diff output in Slack for David.
3. **David:** Obtain colleague’s methodology or 10 additional CI PDFs + replicated picks.
4. **Engineering:** After 10 cases, first pass on EU threshold + top 5 mis-mapped words from error report.

---

## Related files

| File | Role |
|------|------|
| `scripts/build-ci-inventory.mjs` | Word grid + inferred scales |
| `data/culture/ci-norms.json` | Z-score means/SDs |
| `data/culture/ci-pattern-prototypes.json` | Pattern nearest-neighbour |
| `lib/culture/ciEngine.ts` | Scoring + avoidant + pattern |
| `docs/culture/ci-gap-dec15.md` | Launch scope (explicitly not bit-identical yet) |