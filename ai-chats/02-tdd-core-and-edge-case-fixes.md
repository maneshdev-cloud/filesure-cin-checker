# Session 2 — Test-First Engine & Edge-Case Bug Catching

## Stage 2A — TDD Red -> Green (Commit `5b0f644`)
- Wrote `src/codes.js`, a throwing stub `src/cin.js`, and 15 comprehensive behavioral tests in `tests/cin.test.js` covering:
  - Listed/unlisted companies (`L17110MH1973PLC019786`, `U72900KA2015PTC082345`), OPC, Section 8 (`NPL`), `GOI`, `SGC`, `FTC`, `GAP`, `GAT`, `ULL`, `ULT`, `FLC`, `GOC`.
  - Lowercase/tabs/spaces/hyphens normalization while preserving leading zeros (`000123`).
  - Year boundary tests (`1849`, `1850`, `1863`, `currentYear`, `currentYear + 1`).
  - Fixed 12-step validation precedence (e.g. `117110...` triggers `bad_character` at pos 1 before listing-status check; `X17110...` triggers `bad_listing_status`; `L17110MH197OPLC019786` triggers `'O'`/`'0'` lookalike help).
- Ran `npm test` and verified 15/15 failed cleanly against the stub before writing implementation logic.
- Implemented `src/cin.js` and observed 15/15 pass.

## Stage 2B — Real Edge-Case Bug Caught & Fixed (Commit `fa1ffb7`)
- **Audit question:** What happens when users paste real messy text like `"Firm AAA-1234"`, `"Tata Consultancy Services"`, or PDF-copied en-dash `"AAA–1234"`?
- **Red run observation:** Added 3 targeted regression tests to `tests/cin.test.js` and ran `npm test`:
  - `✖ catches extra non-label words around LLPINs and multi-word company prose`: `"Firm AAA-1234"` failed with `actual: 'wrong_length'` instead of `'extra_words'`.
  - `✖ normalizes typographic Unicode dashes pasted from PDFs or documents`: `"AAA–1234"` failed with `actual: 'invalid'` instead of `'llpin_recognized'`.
- **Root causes found:**
  1. `detectExtraWords()` only flagged standalone tokens if `cleaned.length > 21`, completely missing LLPINs (`length > 7`) and digit-less multi-word prose.
  2. `cleanInput()` rejected Unicode dash characters (`\u2013` en-dash) before stripping separators.
- **Fix verified:** Updated `src/cin.js`, confirmed spaced broken CINs (`"L17110 MH 1973 PLC 01978"`, `"L17110 MH 197O PLC 019786"`) stayed unaffected, and verified `18/18` tests passing.
