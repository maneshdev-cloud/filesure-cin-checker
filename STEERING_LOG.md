# AI Steering Log

This log documents how AI work was directed, constrained, verified against primary MCA/regulatory rules, and corrected through test-first development and live browser inspection.

## 1. Research-First Guardrails (Before Writing UI Code)
- **Constraint set:** Verified official MCA CIN and LLPIN structure first (`RESEARCH_NOTES.md`) and selected a zero-dependency ES-module static architecture (`DECISIONS.md`) before touching HTML/CSS.
- **Avoided common AI hallucination #1 (False Checksum Claim):** Explicitly banned any claim that an Indian CIN has a mathematical checksum digit. Instead, enforced a permanent user-visible **Format check limit** banner stating that format validity does not verify company existence or ownership.
- **Avoided common AI hallucination #2 (Industry Name Guessing):** Rather than hardcoding partial/guessed sector names for 5-digit NIC industry codes, preserved the exact 5-digit code cleanly and explained why NIC revisions (`NIC-1987/1998/2004/2008`) prevent reliable single-table guessing.
- **Verified Boundary Year Floor (`1850`):** Rejected an arbitrary modern cutoff like `1956`, verifying real active historical Indian registrations (such as `L99999MH1863PLC000002` incorporated in `1863`) so legitimate 19th-century companies pass cleanly while pre-1850 or future years fail accurately.
- **Researched State & Company Type Edge Cases:** Included transitional/legacy MCA RoC prefixes (`LA`, `TG`, `OD`, `UR`, `UA`, `BH`, `ME`, `MI`) and merged UT legacy notes (`DD`, `DN`), plus specialist entity codes (`GOI`, `SGC`, `FTC`, `GAP`, `GAT`, `ULL`, `ULT`, `FLC`, `GOC`), with explicit transparency notes where older/merged codes exist.

## 2. Mistake #1 Caught by Targeted Edge-Case TDD (Commit `fa1ffb7`)
- **Initial implementation flaw (in commit `5b0f644`):** `detectExtraWords()` in `src/cin.js` only triggered on standalone tokens when `cleaned.length > 21`, and rejected any non-ASCII dash via `/[^A-Z0-9\s-]/`.
- **What broke when tested:**
  1. `"Firm AAA-1234"` had length `11` (`<= 21`), so instead of flagging extra words around an LLPIN, the checker reported a confusing `"Expected 21 characters, found 11"` length error.
  2. Multi-word company names without digits (e.g. `"Tata Consultancy Services"`) hit `"Expected 21 characters, found 23"`.
  3. Typographic en-dashes pasted from PDFs (`"AAA–1234"` with `\u2013`) were wrongly rejected as disallowed punctuation.
- **Steering fix applied & verified:**
  - Wrote failing regression tests in `tests/cin.test.js` first and watched `npm test` fail (`Expected extra_words for "Firm AAA-1234", got "wrong_length"` and `"AAA\u20131234"` failing).
  - Normalized typographic dashes (`\u2010–\u2015`, `\u2212`) to ASCII `-`, flagged standalone LLPINs + extra words (`cleaned.length > 7`), flagged zero-digit multi-word prose, and verified spaced broken CINs (`"L17110 MH 1973 PLC 01978"`, `"L17110 MH 197O PLC 019786"`) still report length and character-position diagnostics cleanly.

## 3. Mistake #2 Caught by Visual Browser & Screenshot Review (Commit `e8f5c1f`)
- **Initial UI flaw (in commit `b8d93e7`):** Running real Chromium Playwright screenshots revealed three UX blemishes unit tests alone did not show:
  1. On canonical LLPIN `"AAA-1234"`, internal hyphen removal marked `changed: true`, so the input echo card displayed `"Value you pasted: AAA-1234"` directly above `"Cleaned value used for checking: AAA-1234"`.
  2. On `1280px` desktop, the 6th slot (`16–21 · REGISTRATION NUMBER`) wrapped alone onto a second row in the anatomy strip instead of forming a cohesive 6-part ribbon.
  3. On `'O'`/`'0'` errors, the same lookalike hint appeared twice in consecutive paragraphs.
- **Steering fix applied & verified:**
  - Compared normalized display values (`llpinFormatted` vs `raw`) before showing `"Cleaned value used for checking"`.
  - Tuned `.anatomy-slot` labels and flex layout so all 6 segments align on one row on desktop while still wrapping cleanly on `390x844` mobile with zero horizontal overflow.
  - Separated error cause (`error.message`) from next-step verification (`error.action`) and re-verified screenshots, clipboard output, and `0` console errors in headless Chromium.

## 4. Mistake #3 Caught in v2 Suggestion Heuristic & Mobile Diff Audit
- **What we tested in v2 TDD (`ca61dd9`):** Added left-to-right multi-defect precedence, 21-char alignment diagnostics, side-by-side comparison (`compareCins`), and close-typo question prompts.
- **Real AI heuristic flaws caught & fixed before committing:**
  1. Raw Hamming-distance-1 matching missed `'TM'` (matched `TN`, `TR`, `TS`, `TG` — 4 states, suppressed) yet blindly matched `'ZZ'` -> `'MZ (Mizoram)'` (`1` raw distance-1 neighbor even though `Z` and `M` have zero visual similarity!).
  2. **Fix verified:** Added `CONFUSABLE_LETTERS` visual/OCR filtering inside `findCloseCodeMatches()` and required visual-confusable evidence for 2-letter state codes (`TM -> TN?`, `ZZ -> ''`), avoiding arbitrary state guesses while keeping unique 3-letter type matches (`PLG -> PLC?`, `PVC -> PTC?`). Verified all `23` automated tests green.
  3. On `390px` mobile Compare mode screenshots, stacked `Value A` / `Value B` rows needed explicit `Value A` / `Value B` micro-labels inside `.compare-cell` on narrow screens so the top-to-bottom diff remains unambiguous.
